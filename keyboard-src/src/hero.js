/* The hero: a head you can touch, and a way through it. One three.js scene with four places (head, field, green, red),
   drawn into half-float targets, joined by a liquid lens, then bloom, colour fringes, grain and tone in one last pass. */
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const CREAM = [0.86, 0.78, 0.65], DARK = [0.035, 0.026, 0.022], CLAY = [0.5, 0.13, 0.045];

/* ---------- Shared GLSL ---------- */
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.1)*.25+noise(p*4.1+3.7)*.125;}`;
/* The studio the glossy things reflect: a cream window, a clay strip, a green edge, a low ceiling */
const ENV = `uniform float uLight;
float box(vec3 r,vec3 n,vec3 u,vec2 h,float s){float d=dot(r,n);if(d<=.02)return 0.;vec3 p=r/d,v=cross(n,u);vec2 q=abs(vec2(dot(p,u),dot(p,v)))-h;return (1.-smoothstep(-s,s,q.x))*(1.-smoothstep(-s,s,q.y));}
vec3 env(vec3 r){vec3 c=mix(vec3(.010,.005,.003),vec3(.075,.036,.02),smoothstep(-.5,1.,r.y));
c+=vec3(1.,.86,.68)*5.2*box(r,normalize(vec3(-.72,.55,.62)),normalize(vec3(.65,0.,.75)),vec2(.34,.5),.05);
c+=vec3(1.,.36,.13)*4.6*box(r,normalize(vec3(.95,.12,.18)),normalize(vec3(-.18,0.,.95)),vec2(.13,1.1),.05);
c+=vec3(.12,.75,.32)*2.6*box(r,normalize(vec3(-.95,-.1,-.25)),normalize(vec3(.25,0.,-.95)),vec2(.12,1.),.07);
c+=vec3(1.,.8,.6)*1.5*box(r,vec3(0.,1.,0.),vec3(1.,0.,0.),vec2(1.1,.35),.25);
return c*uLight;}`;
const N = 14;   /* dents: 0-2 fingertips, 3-13 clicks */

export function start(section, { still = false } = {}) {
  const view = section.querySelector('.hview'), canvas = section.querySelector('canvas'), q = (n) => section.querySelector(`[data-h=${n}]`);
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 820;
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); gl.autoClear = true; gl.setClearColor(0x000000, 1);
  gl.toneMapping = T.NoToneMapping; gl.outputColorSpace = T.LinearSRGBColorSpace;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, 0.01, 120), G = { value: 0 }, light = { value: 1 };
  const shader = (o) => new T.ShaderMaterial({ ...o, uniforms: { uT: G, uLight: light, ...o.uniforms } });
  const place = () => { const g = new T.Group(); g.visible = false; scene.add(g); return g; };
  const W0 = place(), W1 = place(), W2 = place(), W3 = place(), worlds = [W0, W1, W2, W3];
  const back = (g, frag, u = {}) => { const m = new T.Mesh(new T.SphereGeometry(60, 32, 24), shader({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;uniform float uT;${NOISE}void main(){vec3 d=normalize(vD);${frag}}` })); m.renderOrder = -5; m.frustumCulled = false; g.add(m); return m; };
  const BG = '.0112,.0050,.0032';   /* the page's own #1b0f0a, in linear light */

  /* ---------- 1. The head ---------- */
  const dents = { value: Array.from({ length: N }, () => new T.Vector4(0, 9, 0, 0)) }, age = { value: new Float32Array(N).fill(9) }, live = { value: Array.from({ length: N }, () => new T.Vector4()) }, wave = { value: Array.from({ length: N }, () => new T.Vector2()) }, count = { value: 0 }, hole = { value: 0 }, F = { value: V() };
  back(W0, `float g=exp(-dot(d.xy-vec2(0.,.02),d.xy-vec2(0.,.02))*9.)*step(d.z,0.);vec3 c=vec3(${BG})+vec3(.040,.013,.006)*g;gl_FragColor=vec4(c,1.);`);
  const head = new T.Group(); W0.add(head); let surf = null, skin = null;
  const headMat = shader({
    defines: phone ? { LITE: 1 } : {}, uniforms: { uD: live, uA: wave, uN: count, uHole: hole, uF: F },
    vertexShader: `uniform vec4 uD[${N}];uniform int uN;varying vec3 vP,vN,vW;void main(){vec3 p=position;float a=0.;for(int i=0;i<${N};i++){if(i>=uN)break;vec3 q=position-uD[i].xyz;a+=uD[i].w*exp(-dot(q,q)/.020);}p-=normal*a;vP=position;vN=normal;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec4 uD[${N}];uniform vec2 uA[${N}];uniform int uN;uniform float uHole,uT;uniform vec3 uF;uniform mat4 modelMatrix;varying vec3 vP,vN,vW;${NOISE}${ENV}
    void main(){float f=distance(vP,uF);if(f<uHole)discard;vec3 n=normalize(vN),g=vec3(0.);float ring=0.,shade=0.;
      for(int i=0;i<${N};i++){if(i>=uN)break;vec3 q=vP-uD[i].xyz;float r2=dot(q,q),w=uD[i].w,k=uA[i].y,R=uA[i].x,r=sqrt(r2);
        if(w>.002&&r2<.12){float e=exp(-r2/.020);g+=w*e*q*100.;shade+=e*clamp(w*22.,0.,1.);float a=(r-.105)/.006,b=(r-.165-.012*sin(uT*5.))/.006;ring+=clamp(w*24.,0.,1.)*(exp(-a*a)+.45*exp(-b*b));}
        if(k>.02&&r<R+.06){float j=clamp(floor((R-r)/.105+.5),0.,3.);R-=j*.105;if(R>0.){float s=(r-R)/(.008+.006*j),e=exp(-s*s*.25);ring+=k*e*e*e*e*(1.-.2*j);g+=q/max(r,.02)*e*k*.22*sin(s*1.6);}}}
      n=normalize(n-(g-dot(g,n)*n));mat3 m=mat3(modelMatrix);n=normalize(m*n);vec3 v=normalize(cameraPosition-vW),r=reflect(-v,n);
      float nv=clamp(dot(n,v),0.,1.),fr=.075+.925*pow(1.-nv,5.);
      vec3 c=vec3(.016,.008,.005)*(.6+.8*max(dot(n,normalize(vec3(-.5,.6,.6))),0.))+env(r)*fr;
      #ifndef LITE
      c+=env(normalize(mix(r,n,.45)))*.022;
      #endif
                                       /* the softer coat below the clear one */
      c*=1.-.75*clamp(shade,0.,1.)*step(uHole,.001);
      vec3 glow=vec3(.10,1.,.36);
      c+=glow*ring*2.6;
      if(uHole>0.){float e=(f-uHole)/.03;c+=vec3(.25,1.,.45)*4.5*exp(-e*e)+vec3(1.,.7,.25)*1.4*exp(-pow((f-uHole*1.22)/.02,2.));}
      c*=smoothstep(-2.25,-1.0,vP.y);c+=vec3(${BG})*(1.-smoothstep(-2.25,-1.0,vP.y));
      gl_FragColor=vec4(c,1.);}`,
  });
  const loadHead = fetch('./hero/head.bin').then((r) => { if (!r.ok) throw new Error('head ' + r.status); return r.arrayBuffer(); }).then((b) => {
    const w = 232, h = 176, d = new DataView(b), P = new Float32Array(w * h * 3), Q = new Float32Array(w * h * 3), I = [];
    for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n++) {
      const s = (i / w) * 2 * Math.PI, a = s - 0.55 * Math.sin(s), v = j / (h - 1), t = Math.PI * (v - 0.035 * Math.sin(2 * Math.PI * v)), r = (d.getUint16(n * 5, true) / 65535) * 3;
      P.set([Math.sin(t) * Math.sin(a) * r, 0.05 + Math.cos(t) * r, 0.05 + Math.sin(t) * Math.cos(a) * r], n * 3); for (let k = 0; k < 3; k++) Q[n * 3 + k] = d.getInt8(n * 5 + 2 + k) / 127;
      if (phone ? j % 2 === 0 && i % 2 === 0 && j < h - 2 : j < h - 1) { const t = phone ? 2 : 1, e = j * w + ((i + t) % w), z = w * (phone && j + 3 >= h ? h - 1 - j : t); I.push(n, n + z, e, e, n + z, e + z); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setIndex(I);
    skin = new T.Mesh(g, headMat); skin.frustumCulled = false; head.add(skin);
    surf = (dir, up = 0) => { const c = V(0, 0.05, 0.05), u = dir.clone().normalize(); let b = -9, m = 0; for (let i = 0; i < w * h; i++) { const x = P[i * 3] - c.x, y = P[i * 3 + 1] - c.y, z = P[i * 3 + 2] - c.z, k = (x * u.x + y * u.y + z * u.z) / Math.hypot(x, y, z); if (k > b) { b = k; m = i; } } return { p: V(P[m * 3], P[m * 3 + 1], P[m * 3 + 2]), n: V(Q[m * 3], Q[m * 3 + 1], Q[m * 3 + 2]) }; };
  });

  /* ---------- The arms: cream shells, dark joints ---------- */
  const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const up = V(0, 1, 0), seg = (a, b, r1, r2, c, n = 18) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r2, r1, d.length(), phone ? Math.min(n, 12) : n, 1); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return paint(g, c); };
  const ball = (p, r, c, s = [1, 1, 1]) => { const g = new T.SphereGeometry(r, phone ? 10 : 18, phone ? 7 : 12); g.scale(...s); g.translate(p.x, p.y, p.z); return paint(g, c); };
  const metal = shader({ vertexColors: true, uniforms: { uD: dents }, vertexShader: 'varying vec3 vN,vW,vC;void main(){vC=color;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vW,vC;${ENV}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),r=reflect(-v,n);float nv=clamp(dot(n,v),0.,1.),fr=.05+.95*pow(1.-nv,5.);
      float k=max(dot(n,normalize(vec3(-.6,.6,.55))),0.),o=max(dot(n,normalize(vec3(.9,.05,.1))),0.);vec3 c=vC*(vec3(.10,.07,.055)+vec3(1.,.9,.76)*.85*k+vec3(1.,.4,.16)*.4*o)+env(r)*fr*.8;
      float d=length(vW-vec3(0.,.1,0.));c*=mix(1.,.10,smoothstep(1.7,4.6,d));gl_FragColor=vec4(c*uLight,1.);}` });
  const hand = () => {   /* the index fingertip is at the origin and points along +z */
    const parts = [], finger = (base, L, A, r, tilt = 0) => { let p = base.clone(), a = 0; const pts = [p.clone()]; L.forEach((l, i) => { a += A[i]; const d = V(Math.sin(tilt) * Math.cos(a), -Math.sin(a), Math.cos(tilt) * Math.cos(a)); const e = p.clone().addScaledVector(d, l), s = r * (1 - i * 0.13); parts.push(ball(p, s * 1.04, DARK), seg(p.clone().addScaledVector(d, s * 0.55), e.clone().addScaledVector(d, -s * 0.5), s, s * 0.88, CREAM)); p = e; pts.push(p.clone()); }); parts.push(ball(p, r * 0.7, DARK, [1, 1, 1.15])); return p; };
    const tip = finger(V(-0.19, 0, 0), [0.36, 0.26, 0.2], [-0.12, 0.2, 0.16], 0.072);
    finger(V(-0.065, 0.015, 0.02), [0.36, 0.27, 0.2], [0.55, 0.75, 0.5], 0.074); finger(V(0.065, 0.01, 0), [0.33, 0.25, 0.19], [0.75, 0.85, 0.6], 0.071); finger(V(0.185, -0.01, -0.04), [0.27, 0.2, 0.16], [0.9, 0.9, 0.6], 0.063); finger(V(-0.25, -0.08, -0.36), [0.26, 0.22, 0.18], [0.5, 0.25, 0.3], 0.076, -0.5);
    const palm = new T.CapsuleGeometry(0.17, 0.2, 8, 20); palm.rotateZ(Math.PI / 2); palm.scale(1.02, 0.62, 1.75); palm.translate(0, -0.02, -0.27); parts.push(paint(palm, CREAM), seg(V(0, -0.02, -0.5), V(0, -0.02, -0.72), 0.13, 0.13, DARK, 24), seg(V(0, -0.02, -0.6), V(0, -0.02, -0.64), 0.16, 0.16, CLAY, 24));
    const g = mergeGeometries(parts); g.translate(-tip.x, -tip.y, -tip.z - 0.045); return { g, wrist: V(-tip.x, -0.02 - tip.y, -0.74 - tip.z - 0.045) };
  };
  const link = (len, r, big) => mergeGeometries([ball(V(), r * 1.12, DARK), seg(V(0, 0, -r * 1.3), V(0, 0, r * 1.3), r * 0.5, r * 0.5, CLAY), seg(V(0, r * 0.7, 0), V(0, len * 0.3, 0), r * 0.7, r * 0.95, CREAM, 28), seg(V(0, len * 0.3, 0), V(0, len * 0.34, 0), r * 0.7, r * 0.7, DARK, 28), seg(V(0, len * 0.34, 0), V(0, len * 0.88, 0), r * 0.98, r * big, CREAM, 28), seg(V(0, len * 0.86, 0), V(0, len, 0), r * big * 0.7, r * big * 0.7, DARK, 24), seg(V(r * 0.9, len * 0.12, 0), V(r * 0.9, len * 0.8, 0), r * 0.16, r * 0.16, DARK, 10)].map((g) => g));
  const H = hand(), L1 = 2.3, L2 = 3, fore = link(L1, 0.17, 1.25), upper = link(L2, 0.24, 1.3);
  const arms = [ /* shoulder, elbow leans to, where it touches, roll of the hand */
    { s: V(-4.6, -1.3, 0.6), e: V(-0.4, -1, 0.5), spots: [[-1, 0.12, 0.55], [-0.85, -0.45, 0.75], [-1, 0.62, 0.3]], roll: 1.2, at: 0 },
    { s: V(4.7, -2.4, 0.7), e: V(0.5, -1, 0.4), spots: [[0.8, -0.62, 0.7], [1, 0.1, 0.62], [0.55, -0.9, 0.95]], roll: -1.2, at: 1.5 },
    { s: V(3.4, 4.3, 0.9), e: V(1, 0.6, 0.5), spots: [[0.6, 1, 0.42], [0.75, 0.62, 0.62], [0.2, 1, 0.5]], roll: -0.5, at: 3.1 },
  ].map((a, i) => { const g = new T.Group(); const m = [H.g, fore, upper].map((x) => { const k = new T.Mesh(x, metal); k.frustumCulled = false; g.add(k); return k; }); W0.add(g); return { ...a, i, m, g, tip: V(), dir: V(0, 0, -1), press: 0, was: 0, off: 0 }; });
  const CYCLE = 4.6, PRESS = 0.052;
  const pose = (a, tip, dir) => {
    a.m[0].position.copy(tip); const z = dir, x = V().crossVectors(up, z).normalize(), y = V().crossVectors(z, x); const ro = a.roll + (a.turn || 0); x.applyAxisAngle(z, ro); y.applyAxisAngle(z, ro); a.m[0].quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    const w = H.wrist.clone().applyQuaternion(a.m[0].quaternion).add(tip), d = w.clone().sub(a.s), D = Math.min(d.length(), (L1 + L2) * 0.995), u = d.clone().normalize(), c = (L2 * L2 + D * D - L1 * L1) / (2 * L2 * D), h = Math.sqrt(Math.max(0, 1 - c * c)) * L2, o = a.e.clone().addScaledVector(u, -a.e.dot(u)).normalize(), e = a.s.clone().addScaledVector(u, c * L2).addScaledVector(o, h);
    a.m[1].position.copy(w); a.m[1].quaternion.setFromUnitVectors(up, e.clone().sub(w).normalize()); a.m[2].position.copy(e); a.m[2].quaternion.setFromUnitVectors(up, a.s.clone().sub(e).normalize());
  };

  /* ---------- The wordmark: a 5 by 7 pixel face, behind the head ---------- */
  const FACE = { T: '1f040404040404', E: '1f10101e10101f', C: '0f10101010100f', H: '1111111f111111', M: '111b1515111111', O: '0e11111111110e', L: '1010101010101f', D: '1e11111111111e', 0: '0e11111111110e', 1: '040c040404040e' };
  const bits = (ch) => FACE[ch].match(/../g).map((x) => parseInt(x, 16));
  const word = (t) => { const c = document.createElement('canvas'), n = t.length * 6 - 1; c.width = n; c.height = 7; const x = c.getContext('2d'); x.fillStyle = '#fff'; [...t].forEach((ch, i) => bits(ch).forEach((r, y) => { for (let k = 0; k < 5; k++) if (r & (16 >> k)) x.fillRect(i * 6 + k, y, 1, 1); })); const tx = new T.CanvasTexture(c); tx.magFilter = tx.minFilter = T.NearestFilter; tx.generateMipmaps = false;
    const m = new T.Mesh(new T.PlaneGeometry(n / 7, 1), shader({ transparent: true, depthWrite: false, uniforms: { uMap: { value: tx }, uN: { value: new T.Vector2(n, 7) }, uIn: { value: 0 }, uM: { value: new T.Vector2(9, 9) } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D uMap;uniform vec2 uN,uM;uniform float uT,uIn;varying vec2 vU;${NOISE}void main(){vec2 g=vU*uN,i=floor(g),f=abs(fract(g)-.5);float a=texture2D(uMap,(i+.5)/uN).r,w=fwidth(g.x),h=hash(i+3.),s=.44;a*=(1.-smoothstep(s-w,s+w,f.x))*(1.-smoothstep(s-w,s+w,f.y));a*=smoothstep(h*.7,h*.7+.3,uIn);
        float tw=smoothstep(.93,1.,sin(uT*(.5+h)+h*40.)),nr=exp(-dot(i+.5-uM,i+.5-uM)/3.);vec3 c=mix(vec3(.80,.69,.53),vec3(.10,.72,.27),max(tw*.8,nr));gl_FragColor=vec4(c*(.62+.5*tw+nr),a);}` })); m.renderOrder = -2; W0.add(m); return m; };
  const words = [word('TECH'), word('MOLD')];

  /* ---------- The tunnel behind the forehead ---------- */
  const TUN = 15, tunnel = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, TUN, phone ? 36 : 64, phone ? 24 : 60, true), shader({ side: T.BackSide, uniforms: { uGo: { value: 0 } }, vertexShader: 'varying vec2 vU;varying float vZ;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vZ=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform float uT,uGo;varying vec2 vU;varying float vZ;${NOISE}void main(){float z=vU.y*${TUN}.,a=vU.x+z*.055+.06*sin(z*.7+uT*.6);vec3 c=vec3(.006,.003,.002);
      for(int k=0;k<${phone ? 3 : 4};k++){float n=26.+float(k)*17.,i=floor(a*n),h=hash(vec2(mod(i,n),float(k)*7.+1.)),f=abs(fract(a*n)-.5);float l=fract(z*(.08+.12*h)-uT*(.10+.35*h)+h*9.);float s=exp(-f*f*(60.-float(k)*9.))*smoothstep(.45,1.,l)*step(.35,h);
        vec3 t=h<.6?vec3(1.,.55,.16):h<.82?vec3(.12,.95,.38):vec3(1.,.24,.08);c+=t*s*(.5+1.6*h);}
      c+=vec3(1.,.62,.2)*.10*exp(-abs(fract(z*.5-uT*.4)-.5)*22.);float far=smoothstep(4.,13.,vZ);c=mix(c,vec3(1.,.62,.22)*1.5,far);gl_FragColor=vec4(c,1.);}` }));
  tunnel.rotation.x = -Math.PI / 2; W0.add(tunnel);
  const glow = new T.Mesh(new T.CircleGeometry(0.5, 40), new T.MeshBasicMaterial({ color: new T.Color(1.5, 0.93, 0.33) })); W0.add(glow);

  /* ---------- 2 and 3. Fibres: a field of them, and the same field hung from above ---------- */
  const HILL = 'float hill(vec2 p){return sin(p.x*.32+1.)*.45+sin(p.y*.27+p.x*.12)*.55+sin(p.x*.9+p.y*.6)*.12;}';
  const hill = (x, z) => Math.sin(x * 0.32 + 1) * 0.45 + Math.sin(z * 0.27 + x * 0.12) * 0.55 + Math.sin(x * 0.9 + z * 0.6) * 0.12;
  const fibres = (g, count, col, sway) => {
    const b = new T.InstancedBufferGeometry(), S = phone ? 3 : 6, P = [], I = []; for (let i = 0; i <= S; i++) { P.push(-0.5, i / S, 0, 0.5, i / S, 0); if (i < S) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setIndex(I); const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) { const z = 5 - 34 * Math.pow(rnd(), 1.35), w = 3 + (5 - z) * 0.55; o.set([(rnd() - 0.5) * 2 * w, z, 0.6 + rnd() * 0.9, rnd()], i * 4); } b.setAttribute('aO', new T.InstancedBufferAttribute(o, 4)); b.instanceCount = count;
    const m = new T.Mesh(b, shader({ side: T.DoubleSide, uniforms: { uP: { value: V(0, 0, -99) }, uCol: { value: new T.Color(...col[0]) }, uTip: { value: new T.Color(...col[1]) }, uFog: { value: new T.Color(...col[2]) } },
      vertexShader: `attribute vec4 aO;uniform float uT;uniform vec3 uP;varying float vH,vR,vZ,vS;varying float vX;${NOISE}${HILL}void main(){float h=position.y,r=aO.w;vec3 b=vec3(aO.x,hill(aO.xy),aO.y);float w=noise(aO.xy*.35+vec2(uT*.55,uT*.2)),a=(w-.42)*1.5*${sway}+.25*sin(uT*1.7+r*20.);vec2 dir=normalize(vec2(1.,.35+r*.6));vec2 off=dir*a*h*h*aO.z*.8;vec2 pd=b.xz-uP.xz;float pk=exp(-dot(pd,pd)*.9);off+=normalize(pd+.001)*pk*h*1.1;
        vec3 p=b+vec3(off.x,h*aO.z*(1.-.25*abs(a)*h)*(1.-.35*pk),off.y);vec4 v=viewMatrix*modelMatrix*vec4(p,1.);vZ=-v.z;float th=(${phone ? '.016+.0024' : '.010+.0016'}*vZ)*(1.-h*.75)*smoothstep(.35,1.5,vZ);v.x+=position.x*th*2.;vH=h;vR=r;vS=w+pk;vX=position.x;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform vec3 uCol,uTip,uFog;varying float vH,vR,vZ,vS,vX;void main(){vec3 c=mix(uCol*.12,uCol,vH)*(.55+.9*vS);c+=uTip*pow(vH,7.)*(.25+2.2*step(.72,vR)*vS);c*=1.-.5*abs(vX);c=mix(c,uFog,1.-exp(-pow(max(vZ-2.,0.)*.052,1.6)));gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; g.add(m);
    const gr = new T.PlaneGeometry(70, 60, 60, 50); gr.rotateX(-Math.PI / 2); gr.translate(0, 0, -20); const a = gr.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, hill(a.getX(i), a.getZ(i)));
    const mg = new T.Mesh(gr, shader({ side: T.DoubleSide, uniforms: { uCol: m.material.uniforms.uCol, uFog: m.material.uniforms.uFog }, vertexShader: 'varying float vZ;varying vec3 vP;void main(){vP=position;vec4 v=modelViewMatrix*vec4(position,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: `uniform vec3 uCol,uFog;varying float vZ;varying vec3 vP;${NOISE}void main(){vec3 c=uCol*.10*(.5+fbm(vP.xz*2.));gl_FragColor=vec4(mix(c,uFog,1.-exp(-pow(max(vZ-2.,0.)*.052,1.6))),1.);}` })); g.add(mg); return m;
  };
  const GF = [0.24, 0.080, 0.018], field = fibres(W1, phone ? 3200 : 19000, [[0.62, 0.27, 0.06], [1.5, 0.82, 0.24], GF], '1.');
  back(W1, `float h=smoothstep(-.05,.75,d.y);vec3 c=mix(vec3(${GF}),vec3(.028,.010,.005),h);float s=exp(-dot(d-normalize(vec3(.12,.16,-1.)),d-normalize(vec3(.12,.16,-1.)))*16.);c+=vec3(1.,.50,.14)*s*1.15;c+=vec3(.10,.035,.01)*fbm(d.xy*vec2(3.,9.)+uT*.02)*(1.-h);gl_FragColor=vec4(c,1.);`);
  const roof = new T.Group(); roof.scale.y = -1; roof.position.y = 5.2; W2.add(roof);
  const GG = [0.022, 0.085, 0.040], moss = fibres(roof, phone ? 2400 : 12000, [[0.05, 0.32, 0.10], [0.45, 1.2, 0.42], GG], '.6');
  back(W2, `float h=smoothstep(-.7,.6,d.y);vec3 c=mix(vec3(.006,.030,.014),vec3(${GG}),h);c+=vec3(.42,.60,.22)*exp(-pow((d.y+.10)*(d.y<-.10?3.2:7.),2.))*.62*smoothstep(.2,-1.,d.z)*(.55+.45*exp(-d.x*d.x*5.));c+=.05*fbm(d.xy*vec2(2.5,8.)+uT*.02);gl_FragColor=vec4(c,1.);`);
  { /* rocks and slender trees growing downward */
    const parts = []; for (let i = 0; i < 26; i++) { const x = (rnd() < 0.5 ? -1 : 1) * (2.4 + rnd() * 9), z = -2 - rnd() * 20, h = 1.2 + rnd() * 3.4, y = hill(x, z); const g = new T.ConeGeometry(0.22 + rnd() * 0.5, h, 7, 5); const a = g.attributes.position; for (let k = 0; k < a.count; k++) { const s = 1 + 0.35 * Math.sin(a.getY(k) * 5 + i) * 0.5; a.setX(k, a.getX(k) * s); a.setZ(k, a.getZ(k) * s); } g.translate(x, y + h / 2 - 0.2, z); parts.push(paint(g, [0.5 + rnd() * 0.5, 0, 0])); }
    const g = mergeGeometries(parts); g.computeVertexNormals(); const m = new T.Mesh(g, shader({ side: T.DoubleSide, vertexColors: true, uniforms: { uFog: { value: new T.Color(...GG) } }, vertexShader: 'varying vec3 vN;varying float vZ,vC;void main(){vC=color.r;vN=normalize(mat3(modelMatrix)*normal);vec4 v=modelViewMatrix*vec4(position,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 uFog;varying vec3 vN;varying float vZ,vC;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vec3(.035,.15,.06)*vC*(.35+1.3*abs(dot(n,normalize(vec3(-.5,-.7,.4)))));gl_FragColor=vec4(mix(c,uFog*1.3,1.-exp(-vZ*.06)),1.);}' })); roof.add(m);
  }
  /* Glass shards that gather into the number of projects */
  const cells = []; [...'10'].forEach((ch, i) => bits(ch).forEach((r, y) => { for (let k = 0; k < 5; k++) if (r & (16 >> k)) cells.push([i * 5.4 + k - 5 + (i ? 0.3 : 0.6), 3 - y]); }));
  const SH = phone ? 190 : 460, tri = new T.TetrahedronGeometry(1); tri.scale(1, 1.25, 0.5); const sg = new T.InstancedBufferGeometry(); sg.setAttribute('position', tri.attributes.position); sg.setAttribute('normal', tri.attributes.normal); sg.instanceCount = SH;
  { const A = new Float32Array(SH * 4), B = new Float32Array(SH * 4); for (let i = 0; i < SH; i++) { const c = cells[i % cells.length], t = rnd() * 6.283, r = 1.1 + rnd() * 3.2; A.set([Math.cos(t) * r * 1.25, (rnd() - 0.5) * 3.4, Math.sin(t) * r * 0.8 - 0.4, rnd()], i * 4); B.set([(c[0] + (rnd() - 0.5) * 0.75) * 0.25, (c[1] + (rnd() - 0.5) * 0.75) * 0.25, (rnd() - 0.5) * 0.22, rnd()], i * 4); } sg.setAttribute('aA', new T.InstancedBufferAttribute(A, 4)); sg.setAttribute('aB', new T.InstancedBufferAttribute(B, 4)); }
  const shards = new T.Mesh(sg, shader({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uK: { value: 0 }, uS: { value: 1 } }, vertexShader: `attribute vec4 aA,aB;uniform float uT,uK,uS;varying vec3 vN,vW;varying float vR;vec3 rot(vec3 p,vec3 a,float t){return mix(dot(a,p)*a,p,cos(t))+cross(a,p)*sin(t);}void main(){float k=smoothstep(0.,1.,clamp(uK*1.5-aA.w*.5,0.,1.)),t=uT*(.12+.1*aA.w);vec3 a=aA.xyz;a.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*a.xz;a.y+=.25*sin(uT*.6+aA.w*30.);vec3 b=aB.xyz;vec3 c=mix(a,b,k);c.xz+=sin(k*3.1416)*vec2(sin(aA.w*40.),cos(aA.w*40.))*.7;
      vec3 ax=normalize(aA.xyz+.01);float s=mix(.055+.13*aA.w*aA.w,.088+.03*aB.w,k),g=aA.w*20.+uT*mix(.7,.12,k);vR=aB.w;vN=normalize(rot(normal/vec3(1.,1.25,.5),ax,g));vec4 w=modelMatrix*vec4(c*uS+rot(position,ax,g)*s*uS,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uK;varying vec3 vN,vW;varying float vR;${ENV}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float f=.10+.9*pow(1.-abs(dot(n,v)),3.);vec3 r=reflect(-v,n);vec3 c=env(r)*1.1+mix(vec3(.55,.95,.55),vec3(1.,.86,.5),vR)*(.16+f*1.1)+vec3(1.,.8,.4)*uK*.22;gl_FragColor=vec4(c,.34+.5*f+.16*uK);}` })); shards.frustumCulled = false; W2.add(shards);

  /* ---------- 4. The red place: an orb and ten cards ---------- */
  back(W3, `float g=exp(-dot(d.xy,d.xy)*3.)*step(d.z,0.);vec3 c=mix(vec3(.035,.006,.003),vec3(.21,.034,.012),smoothstep(-.6,.7,d.y+.25*fbm(d.xy*2.+uT*.03)));c+=vec3(.55,.11,.03)*g*.55;gl_FragColor=vec4(c,1.);`);
  const orb = new T.Mesh(new T.IcosahedronGeometry(0.74, phone ? 9 : 28), shader({ vertexShader: `uniform float uT;varying vec3 vN,vW;varying float vH;float f(vec3 p){return sin(p.x*5.+uT*1.3)*sin(p.y*4.+uT)*sin(p.z*5.-uT*.8);}void main(){vec3 n=normalize(position);float b=pow(.5+.5*sin(uT*2.2),6.),h=f(n);vH=h;vec3 p=position*(1.+.09*h+.05*b);vN=normalize(mat3(modelMatrix)*(n-.32*vec3(f(n+vec3(.02,0,0))-h,f(n+vec3(0,.02,0))-h,f(n+vec3(0,0,.02))-h)/.02*.3));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uT;varying vec3 vN,vW;varying float vH;${ENV}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float f=pow(1.-max(dot(n,v),0.),2.2),b=pow(.5+.5*sin(uT*2.2),6.);vec3 c=mix(vec3(.55,.06,.015),vec3(1.7,.52,.12),clamp(f+vH*.4,0.,1.))*(.55+.6*b+f*1.3)+env(reflect(-v,n))*.10;gl_FragColor=vec4(c,1.);}` })); W3.add(orb);
  const ringG = new T.Group(); W3.add(ringG); const cardsTex = { value: null }, cardG = new T.PlaneGeometry(1.45, 1, 16, 1); { const a = cardG.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getX(i) / 2.55; a.setXYZ(i, Math.sin(t) * 2.55, a.getY(i), Math.cos(t) * 2.55); } }
  const cards = Array.from({ length: 10 }, (_, i) => { const m = new T.Mesh(cardG, shader({ side: T.DoubleSide, transparent: true, uniforms: { uMap: cardsTex, uI: { value: i }, uOn: { value: 0 } }, vertexShader: 'varying vec2 vU;varying float vZ;void main(){vU=uv;vec4 v=modelViewMatrix*vec4(position,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform sampler2D uMap;uniform float uI,uOn;varying vec2 vU;varying float vZ;void main(){vec2 u=vU,p=(u-.5)*vec2(1.45,1.),q=abs(p)-vec2(.725,.5)+.06;float d=length(max(q,0.))-.06,e=max(fwidth(d),.002),a=1.-smoothstep(-e,e,d);if(a<.02)discard;if(!gl_FrontFacing)u.x=1.-u.x;vec2 c=vec2(mod(uI,5.),1.-floor(uI/5.));vec3 t=texture2D(uMap,(c+mix(vec2(.004),vec2(.996),u))/vec2(5.,2.)).rgb;t=pow(t,vec3(2.2))*(gl_FrontFacing?.95:.14);t=mix(t,vec3(.10,.018,.008),smoothstep(4.2,8.5,vZ)*.75);t+=vec3(1.,.55,.2)*uOn*(1.-smoothstep(0.,.014,abs(d+.008)));gl_FragColor=vec4(t,a);}` })); m.rotation.y = (i / 10) * Math.PI * 2; ringG.add(m); return m; });
  const dust = (g, n, c, box) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(rnd() - 0.5) * box[0], (rnd() - 0.5) * box[1] + box[3], (rnd() - 0.5) * box[2] - 2], i * 3); const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(b, shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uC: { value: new T.Color(...c) }, uPx: px }, vertexShader: 'uniform float uT,uPx;varying float vA;void main(){vec3 p=position;p.y+=.4*sin(uT*.3+position.x*3.);p.x+=.4*sin(uT*.2+position.z*2.);vec4 v=modelViewMatrix*vec4(p,1.);vA=.5+.5*sin(uT*.9+position.x*50.);gl_PointSize=clamp(uPx*.013/max(-v.z,.2),1.,14.);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 uC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC*vA*max(0.,1.-r),1.);}' })); m.frustumCulled = false; g.add(m); };
  const px = { value: 1 }; dust(W1, phone ? 90 : 240, [1.2, 0.7, 0.25], [14, 5, 18, 2.4]); dust(W2, phone ? 70 : 200, [0.6, 0.95, 0.4], [12, 6, 12, 1]); dust(W3, phone ? 90 : 260, [1.1, 0.32, 0.1], [11, 7, 11, 0]);

  /* ---------- Drawing: two places when they meet, then lens, bloom and tone ---------- */
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
  const pass = (u, frag) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vU;' + frag });
  const rt = (n, s = 0, depth = false) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: s, depthBuffer: depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), A = rt('a', phone ? 0 : 4, true), B = rt('b', phone ? 0 : 4, true), C = rt('c'), b1 = rt(), b2 = rt(), d1 = rt(), d2 = rt();
  const run = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, quadCam); };
  const lens = pass({ a: { value: A.texture }, b: { value: B.texture }, k: { value: 0 }, asp: { value: 1 }, uT: G }, `uniform sampler2D a,b;uniform float k,asp,uT;void main(){vec2 p=(vU-.5)*vec2(asp,1.);float R=k*1.25*length(vec2(asp,1.))*.5,w=.012*sin(atan(p.y,p.x)*3.+uT*2.)*(1.-k),r=length(p),q=r/max(R+w*step(.001,k),1e-4);vec3 c;
    if(q<1.){float z=sqrt(1.-q*q),s=mix(1.,mix(.35,1.,k),1.-k);vec2 u=.5+(p*mix(2.1-1.1*z,1.,smoothstep(.45,1.,k)))/vec2(asp,1.);c=texture2D(b,clamp(u,.001,.999)).rgb;c+=vec3(1.,.8,.55)*pow(1.-z,4.)*.55*(1.-k);}
    else{vec2 u=.5+p*(1.-.35*k-.10*exp(-(q-1.)*6.)*step(.001,k))/vec2(asp,1.);c=texture2D(a,u).rgb;}gl_FragColor=vec4(min(c,vec3(24.)),1.);}`);
  const down = pass({ t: { value: null }, s: { value: new T.Vector2() }, th: { value: 0 } }, 'uniform sampler2D t;uniform vec2 s;uniform float th;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(texture2D(t,vU+vec2(x,y)*s).rgb,vec3(9.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.7,l+step(th,.001)),1.);}');
  const blur = pass({ t: { value: null }, s: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,vU).rgb*.227;c+=(texture2D(t,vU+s*1.385).rgb+texture2D(t,vU-s*1.385).rgb)*.316;c+=(texture2D(t,vU+s*3.23).rgb+texture2D(t,vU-s*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const last = pass({ t: { value: C.texture }, x: { value: b1.texture }, y: { value: d1.texture }, uT: G, asp: { value: 1 }, m: { value: new T.Vector2(0.5, 0.5) }, v: { value: new T.Vector2() }, ca: { value: 1 }, dim: { value: 1 } }, `uniform sampler2D t,x,y;uniform float uT,asp,ca,dim;uniform vec2 m,v;${NOISE}void main(){vec2 p=vU-.5,e=(vU-m)*vec2(asp,1.);float g=exp(-dot(e,e)*16.),r=length(e);vec2 u=vU-v*g*.55+normalize(e+1e-4)*sin(r*46.-uT*9.)*g*length(v)*.10;vec2 o=p*dot(p,p)*.016*ca+v*g*.10;
    vec3 c=${phone ? 'texture2D(t,u).rgb' : 'vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b)'}+texture2D(x,u).rgb*.42+texture2D(y,u).rgb*.36;c*=dim*(1.-dot(p,p)*.75);
    c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.14);c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.62);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.30);c+=(hash(gl_FragCoord.xy+fract(uT)*91.)-.5)*.018;gl_FragColor=vec4(c,1.);}`);

  /* ---------- Size ---------- */
  let W = 1, Hh = 1, asp = 1, tall = false, sharp = 1, Z = 6.4;
  const resize = () => {
    W = view.clientWidth; Hh = view.clientHeight; if (!W || !Hh) return; asp = W / Hh; tall = asp < 0.85;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.6) * sharp); gl.setSize(W, Hh, false); const w = canvas.width, h = canvas.height; px.value = h;
    for (const r of [A, B, C]) r.setSize(w, h); const s1 = phone ? 3 : 2; for (const r of [b1, b2]) r.setSize(w >> s1, h >> s1); for (const r of [d1, d2]) r.setSize(w >> 4, h >> 4);
    lens.uniforms.asp.value = last.uniforms.asp.value = asp; cam.aspect = asp; Z = tall ? 8.6 : Math.max(6, 7.8 / Math.max(asp, 0.85) * 0.9);
    const zz = -2.3, vh = 2 * (Z - zz) * Math.tan((35 * Math.PI) / 360), vw = vh * asp;
    if (tall) { const w2 = vw * 0.86, k = w2 / words[0].geometry.parameters.width; words[0].position.set(0, vh * 0.318, zz); words[1].position.set(0, -vh * 0.235, zz); words.forEach((m) => m.scale.setScalar(k)); }
    else { const gap = 2.1, w2 = Math.min((vw * 0.94 - gap) / 2, vh * 1.05), k = w2 / words[0].geometry.parameters.width; words.forEach((m, i) => { m.position.set((i ? 1 : -1) * (gap / 2 + w2 / 2), 0.0, zz); m.scale.setScalar(k); }); }
    shards.material.uniforms.uS.value = tall ? 0.62 : 1; kick();
  };

  /* ---------- Input ---------- */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, u: 0.5, v: 0.5, vx: 0, vy: 0 }, ray = new T.Raycaster(), look = { y: 0, x: 0 }, pokes = []; let away = 0, holdOn = false, K = 0, spin = 0, spinV = 0, drag = null, slot = 3, over = -1;
  const xy = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };
  addEventListener('pointermove', (e) => { if (!seen) return; const [x, y] = xy(e); if (e.pointerType !== 'touch' || drag) { ptr.x = clamp(x, -1.2, 1.2); ptr.y = clamp(y, -1.2, 1.2); } if (drag) { spinV = ((e.clientX - drag.x) / W) * 3.2; spin += spinV; drag.x = e.clientX; drag.d += Math.abs(e.movementX || 0); } kick(); }, { passive: true });
  const dent = (P, amp = 0.075) => { slot = slot >= N - 1 ? 3 : slot + 1; dents.value[slot].set(P.x, P.y, P.z, amp); age.value[slot] = 0; };
  const poke = (x, y) => {
    if (!skin || p > 0.1 && p < 0.93) return false; ray.setFromCamera({ x, y }, cam); const h = ray.intersectObject(skin, false)[0]; if (!h) return false;
    dent(skin.worldToLocal(h.point.clone())); const t = performance.now(); pokes.push(t); while (pokes[0] < t - 7000) pokes.shift(); if (pokes.length >= 6 && !still) { away = 3.4; pokes.length = 0; say('Give it a moment'); } kick(); return true;
  };
  const hint = q('hint'), idle = hint.textContent; let sayT = 0; const say = (t) => { hint.textContent = t; sayT = 3.4; };
  canvas.addEventListener('click', (e) => { const [x, y] = xy(e); if (e.pointerType === 'touch') { ptr.x = x; ptr.y = y; } if (poke(x, y)) return; if (at(3) && over >= 0 && !(drag0 > 6)) location.hash = '#work'; });
  let drag0 = 0;
  canvas.addEventListener('pointerdown', (e) => { const [x, y] = xy(e); if (at(2)) { hold(true); } if (at(3)) { drag = { x: e.clientX, d: 0 }; ptr.x = x; ptr.y = y; } });
  const release = () => { hold(false); if (drag) { drag0 = drag.d; drag = null; } }; addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release);
  canvas.addEventListener('contextmenu', (e) => { if (holdOn || at(2)) e.preventDefault(); });
  const hold = (yes) => { holdOn = yes; q('hold').toggleAttribute('data-down', yes); kick(); }, hb = q('hold');
  hb.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(true); }); hb.addEventListener('contextmenu', (e) => e.preventDefault()); hb.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) hold(true); } }); hb.addEventListener('keyup', () => hold(false)); hb.addEventListener('blur', () => hold(false));

  /* ---------- Scroll ---------- */
  const CUT = [0.335, 0.5, 0.67, 0.845], HALF = phone ? 0.015 : 0.022, at = (k) => p > CUT[k - 1] && p < CUT[k];
  const where = () => { const r = section.getBoundingClientRect(), d = r.height - view.clientHeight; return d > 40 ? clamp(-r.top / d) : 0; };
  const caps = [...section.querySelectorAll('[data-from]')].map((e) => ({ e, a: +e.dataset.from, b: +e.dataset.to, on: null }));

  /* ---------- What each place looks like at scroll p ---------- */
  const show = (k) => worlds.forEach((g, i) => { g.visible = i === k; });
  const lookAt = (x, y, z, a, b, c, roll = 0) => { cam.position.set(x, y, z); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(a, b, c); };
  const fov = (f) => { if (cam.fov !== f) { cam.fov = f; } cam.updateProjectionMatrix(); };
  const draw = [
    () => {   /* the head: at the start, and again from behind at the end */
      const end = p > 0.6, d = end ? 0 : ease(0.05, 0.13, p), go = end ? 0 : ease(0.17, 0.355, p), g2 = Math.pow(go, 1.35); light.value = 1; words.forEach((m) => { m.visible = !end || p > 0.93; });
      hole.value = end ? 0 : 0.40 * ease(0.15, 0.225, p); tunnel.visible = glow.visible = hole.value > 0; const f = F.value; tunnel.position.set(f.x, f.y, f.z - 0.02 - TUN / 2); glow.position.set(f.x, f.y, f.z - TUN);
      if (end) { const k = ease(0.845, 0.985, p); fov(35); lookAt(0, mix(0.5, 0, k) + (tall ? 0 : 0), mix(2.6, Z, k), 0, mix(0.45, 0, k), 0); cam.projectionMatrix.elements[9] = tall ? 0.03 * k : 0; }
      else { const z = mix(mix(Z, 4.2, d * 0.55), f.z - TUN + 1.2, g2), y = mix(0, f.y, ease(0.08, 0.2, p)); fov(mix(35, 78, ease(0.2, 0.32, p))); lookAt(f.x * go + ptr.sx * 0.1 * (1 - go), y + ptr.sy * 0.06 * (1 - go), z, f.x * go, y * 1.0, z - 5, go * 1.9); }
    },
    () => { const k = clamp((p - CUT[0] + HALF) / (CUT[1] - CUT[0] + 2 * HALF)), u = ease(0.55, 1, k); fov(tall ? 58 : 46); light.value = 1; lookAt(ptr.sx * 0.25, 1.75 + u * 3.4 + 0.1 * Math.sin(now * 0.4), 5.2 - k * 8.5, ptr.sx * 0.9, 1.35 + u * 8 + ptr.sy * 0.25, 5.2 - k * 8.5 - 6, 0.05 * Math.sin(now * 0.3) + (1 - ease(0, 0.4, k)) * 0.35);
      ray.setFromCamera({ x: ptr.x, y: ptr.y }, cam); const t = (cam.position.y - 0.7) / Math.max(-ray.ray.direction.y, 1e-3); field.material.uniforms.uP.value.set(0, 0, -99); if (ray.ray.direction.y < -0.02 && t < 24) field.material.uniforms.uP.value.copy(ray.ray.at(t, V())); },
    () => { const k = clamp((p - CUT[1] + HALF) / (CUT[2] - CUT[1] + 2 * HALF)), u = 1 - ease(0, 0.35, k); fov(tall ? 56 : 44); light.value = 0.8; shards.position.set(0, tall ? 0.75 : 0.75, 0); lookAt(ptr.sx * 0.35, 0.55 - u * 2.2 + ptr.sy * 0.15, 6 - k * 1.1, 0, 0.75 + u * 3 + (tall ? -0.15 : -0.1), 0, u * -0.4); },
    () => { const k = clamp((p - CUT[2] + HALF) / (CUT[3] - CUT[2] + 2 * HALF)); fov(tall ? 50 : 36); light.value = 0.9; const r = mix(8.2, 6.9, ease(0, 0.6, k)); lookAt(ptr.sx * 0.4, 1.15 + ptr.sy * 0.25, r * (tall ? 1.22 : 1), 0, tall ? -0.5 : -0.95, 0, (1 - ease(0, 0.35, k)) * 0.25); ringG.rotation.y = -k * 3.6 + spin + now * 0.03; ringG.updateMatrixWorld(true);
      over = -1; if (at(3)) { ray.setFromCamera({ x: ptr.x, y: ptr.y }, cam); const h = ray.intersectObjects(cards, false)[0]; if (h && h.distance < r * (tall ? 1.22 : 1)) over = cards.indexOf(h.object); } cards.forEach((m, i) => { const o = m.material.uniforms.uOn; o.value += ((i === over ? 1 : 0) - o.value) * 0.15; }); },
  ];
  const DAB = V(), rig = new T.Object3D();   /* what the arms follow: the head, but never round to its far side */
  const life = (dt) => {   /* the head, its three arms and every dent */
    const end = p > 0.6, d = end ? 0 : ease(0.05, 0.11, p); away = Math.max(0, away - dt); const turned = away > 0 && p < 0.05 ? 1 : 0, back2 = end ? 1 - ease(0.86, 0.965, p) : 0;
    const ty = (turned ? 2.3 : ptr.x * 0.55) * (1 - d), tx = (turned ? 0.1 : -ptr.y * 0.3) * (1 - d), s = 1 - Math.exp(-dt * (turned ? 3.4 : 4.5)); look.y += ((still ? 0 : ty) - look.y) * s; look.x += ((still ? 0 : tx) - look.x) * s;
    head.rotation.set(look.x + 0.02 * Math.sin(now * 0.7) * (1 - d), look.y + back2 * Math.PI, 0.015 * Math.sin(now * 0.5) * (1 - d)); head.position.y = 0.02 * Math.sin(now * 0.9) * (1 - d); head.updateMatrixWorld(true); rig.rotation.set(head.rotation.x, clamp(look.y, -0.6, 0.6), head.rotation.z); rig.position.copy(head.position); rig.updateMatrixWorld(true);
    for (let i = 0; i < N; i++) { age.value[i] = Math.min(9, age.value[i] + dt); if (i > 2) dents.value[i].w *= Math.exp(-dt * 0.75); }
    count.value = 0; const pack = () => { count.value = 0; for (let i = 0; i < N; i++) { const k = Math.exp(-age.value[i] * 1.25), w = dents.value[i].w; if (w < 0.002 && k < 0.02 || dents.value[i].y > 5) continue; live.value[count.value].copy(dents.value[i]); wave.value[count.value++].set(age.value[i] * 0.62, k); } }; pack();
    if (!surf) return; const armsOut = end ? 1 - ease(0.94, 0.99, p) : 0;
    for (const a of arms) {
      const c = (now + a.at) / CYCLE, n = Math.floor(c), f = c - n, S = a.S || (a.S = a.spots.map((v) => surf(V(...v)))), hero = a.i === 2, A0 = S[(n + 3) % 3], A1 = S[(n + 1 + 3) % 3];
      const mv = ease(0.62, 0.98, f); let P = A0.p.clone().lerp(A1.p, mv), Nn = A0.n.clone().lerp(A1.n, mv).normalize(), lift = still ? -PRESS * 0.8 : mix(0.30, -PRESS, ease(0.06, 0.2, f)) + ease(0.42, 0.62, f) * (0.30 + PRESS); 
      lift += (turned ? 1.1 : 0) * 1; a.off += (((turned ? 1 : 0) + armsOut * 2.6) - a.off) * (1 - Math.exp(-dt * 4)); lift = lift - (turned ? 1.1 : 0) + a.off * 1.2;
      if (hero) { const w = end ? 0 : ease(0.04, 0.095, p); P.lerp(F.value, w); Nn.lerp(FN, w).normalize(); const press = mix(0.32, -0.07, ease(0.09, 0.125, p)); lift = mix(lift, press, w) + (end ? 0 : ease(0.145, 0.2, p) * 5); }
      else if (!end) lift += ease(0.07, 0.17, p) * 4;
      const D = Nn.clone(); const back3 = Math.max(0, lift - 0.34); DAB.copy(P).addScaledVector(Nn, clamp(lift, -0.075, 0.34)); const tip = rig.localToWorld(DAB.clone()), dir = D.applyQuaternion(rig.quaternion).negate(); const w2 = hero && !end ? ease(0.04, 0.095, p) : 0; if (hero) dir.lerp(V(-0.35, -0.55, -0.75), 0.55 * (1 - w2)).lerp(V(-0.86, -0.12, -0.42), 0.9 * w2).normalize(); else dir.lerp(V(-Math.sign(a.s.x), 0.12, -0.42).normalize(), 0.45).normalize();
      a.turn = 1.7 * w2; pose(a, tip, dir); a.g.position.copy(dir).multiplyScalar(-back3); const amp = Math.abs(look.y) > 0.62 ? 0 : Math.max(0, -lift); dents.value[a.i].set(P.x, P.y, P.z, amp); if (amp > 0.004 && a.was <= 0.004) age.value[a.i] = 0; a.was = amp; a.m.forEach((m) => { m.visible = lift < 5; });
    }
    pack();
    const wm = words[0].material.uniforms; for (const m of words) { const u = m.material.uniforms; u.uIn.value = Math.min(1, u.uIn.value + dt * (still ? 9 : 0.75)); ray.setFromCamera({ x: ptr.x, y: ptr.y }, cam); const h = p < 0.05 && ray.intersectObject(m, false)[0]; h ? u.uM.value.set(h.uv.x * u.uN.value.x, h.uv.y * 7) : u.uM.value.set(-99, -99); }
  };
  const FN = V(0, 0.45, 0.9);

  /* ---------- Loop ---------- */
  let p = 0, now = 0, prev = 0, raf = 0, seen = false, ready = false, left = 0;
  const frame = (dt) => {
    now += dt; G.value = now % 1000; if (still) p = 0; else { const w = where(); p += (w - p) * (1 - Math.exp(-dt * (phone ? 11 : 5.5))); if (Math.abs(w - p) < 2e-5) p = w; if (Math.abs(w - p) > 0.45) p = w; }
    const e = 1 - Math.exp(-dt * 6); ptr.sx += (ptr.x - ptr.sx) * e; ptr.sy += (ptr.y - ptr.sy) * e; const nu = (ptr.sx + 1) / 2, nv = (ptr.sy + 1) / 2; ptr.vx = mix(ptr.vx, clamp((nu - ptr.u) * 1.6, -0.06, 0.06), 0.3); ptr.vy = mix(ptr.vy, clamp((nv - ptr.v) * 1.6, -0.06, 0.06), 0.3); ptr.u = nu; ptr.v = nv; last.uniforms.m.value.set(nu, nv); last.uniforms.v.value.set(still ? 0 : ptr.vx, still ? 0 : ptr.vy);
    if (!drag) { spin += spinV; spinV *= Math.exp(-dt * 2.4); } K = clamp(K + (holdOn && at(2) ? dt / 1.3 : -dt / 1.6)); shards.material.uniforms.uK.value = K * K * (3 - 2 * K); section.toggleAttribute('data-gathered', K > 0.85);
    if (sayT > 0 && (sayT -= dt) <= 0) hint.textContent = idle;
    const near = CUT.findIndex((c) => Math.abs(p - c) < HALF), k = near < 0 ? 0 : ease(CUT[near] - HALF, CUT[near] + HALF, p), here = near < 0 ? CUT.filter((c) => p > c).length : near, ix = [0, 1, 2, 3, 0];
    const shoot = (i, to) => { draw[ix[i]](); if (ix[i] === 0) life(dt * 1); show(ix[i]); gl.setRenderTarget(to); gl.render(scene, cam); };
    /* near the last cut both the red place and the head are drawn; the head reads p itself */
    shoot(here, A); if (near >= 0) shoot(near + 1, B); let D = A; if (near >= 0) { lens.uniforms.k.value = k; run(lens, C); D = C; } last.uniforms.t.value = D.texture;   /* the lens only runs while two places meet */
    down.uniforms.t.value = D.texture; down.uniforms.s.value.set(1 / C.width, 1 / C.height); down.uniforms.th.value = 0.62; run(down, b1);
    const bl = (x, y) => { blur.uniforms.t.value = x.texture; blur.uniforms.s.value.set(1 / x.width, 0); run(blur, y); blur.uniforms.t.value = y.texture; blur.uniforms.s.value.set(0, 1 / x.height); run(blur, x); };
    bl(b1, b2); down.uniforms.t.value = b1.texture; down.uniforms.s.value.set(1 / b1.width, 1 / b1.height); down.uniforms.th.value = 0; run(down, d1); bl(d1, d2); if (!phone) bl(d1, d2); last.uniforms.ca.value = 1 + 3.5 * Math.sin(Math.PI * k) + 2.2 * (p < 0.4 ? ease(0.2, 0.3, p) * (1 - ease(0.335, 0.37, p)) : 0); run(last, null);
    for (const c of caps) { const on = p >= c.a && p < c.b; if (on !== c.on) { c.on = on; c.e.toggleAttribute('data-on', on); c.e.inert = !on; } }
    const w = here === 0 && p < 0.1 || p > 0.97 ? 'touch' : at(2) ? 'hold' : at(3) ? (drag ? 'drag' : 'spin') : ''; if (canvas.dataset.can !== w) canvas.dataset.can = w;
    canvas.dataset.frames = +(canvas.dataset.frames || 0) + 1; canvas.dataset.p = p.toFixed(4);
  };
  const loop = (t) => { raf = 0; const raw = (t - prev) / 1000 || 0.016, dt = Math.min(0.05, raw); prev = t; if (due) { due = false; resize(); } frame(dt);   /* a new size clears the canvas, so it is only set right before drawing */
    if (raw < 0.25 && tuning) { span += raw; if (++ticks === 24) { const ms = (span / ticks) * 1000; ticks = span = 0;   /* fewer pixels, not fewer frames; if fewer pixels do not help (battery saver), give them back */
        if (trial) { const helped = ms < trial * 0.9; trial = 0; if (!helped && ++misses > 1) { sharp = Math.min(1, sharp + 0.3); tuning = false; due = true; return next(); } }
        if (ms > 19.5 && sharp > 0.5) { trial = ms; sharp = Math.max(0.5, sharp - 0.17); due = true; } } }
    next(); };
  let ticks = 0, span = 0, trial = 0, misses = 0, tuning = true, due = false; const next = () => {
    if (seen && !document.hidden && (!still || --left > 0)) raf = requestAnimationFrame(loop); };
  const kick = () => { left = 40; if (!raf && seen && ready && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; if (seen) kick(); else { cancelAnimationFrame(raf); raf = 0; } }, { threshold: 0 }).observe(view);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  new ResizeObserver(() => { if (view.clientWidth === W && view.clientHeight === Hh) return; if (raf) due = true; else resize(); }).observe(view);
  section.querySelector('[data-again]').addEventListener('click', () => scrollTo({ top: section.offsetTop + 2, behavior: 'instant' }));
  return loadHead.then(async () => {
    const f = surf(V(0, 0.62, 0.86)); F.value.copy(f.p); FN.copy(f.n); p = still ? 0 : where(); resize(); show(p > 0.6 || p < 0.36 ? 0 : 1); await gl.compileAsync(scene, cam); ready = true; kick(); requestAnimationFrame(() => requestAnimationFrame(() => section.toggleAttribute('data-ready', true)));
    /* the other places are prepared while the visitor looks at the head */
    new T.TextureLoader().load('./hero/cards.webp', (t) => { t.anisotropy = 4; cardsTex.value = t; gl.initTexture(t); });
    for (const g of [W1, W2, W3]) { await new Promise((r) => setTimeout(r, 250)); worlds.forEach((x) => { x.visible = x === g; }); const c = gl.compileAsync(scene, cam); show(0); await c.catch(() => {}); if (p > 0.1) continue; const keep = cam.position.clone(), kq = cam.quaternion.clone(); cam.position.set(0, 1.2, 6); cam.quaternion.identity(); cam.updateMatrixWorld(); worlds.forEach((x) => { x.visible = x === g; }); gl.setRenderTarget(d2); gl.render(scene, cam); cam.position.copy(keep); cam.quaternion.copy(kq); show(0); }
  });
}
