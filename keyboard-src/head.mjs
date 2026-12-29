/* The head: a signed distance field, traced from its centre. Saved as a grid of radius + normal. */
import fs from 'fs';
const L=Math.hypot, cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k0=L(a,b,d),k1=L(a/r[0],b/r[1],d/r[2]);return k1?k0*(k0-1)/k1:-Math.min(...r)};
const cap=(x,y,z,a,b,r1,r2)=>{const p=[x-a[0],y-a[1],z-a[2]],q=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],h=cl((p[0]*q[0]+p[1]*q[1]+p[2]*q[2])/(q[0]**2+q[1]**2+q[2]**2));return L(p[0]-q[0]*h,p[1]-q[1]*h,p[2]-q[2]*h)-(r1+(r2-r1)*h)};
const u=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4}, sub=(a,b,k)=>-u(-a,b,k);
export function sd(X,y,z){const x=Math.abs(X);
 let d=ell(x,y,z,[0,.42,-.16],[.76,.8,.94]);
 d=u(d,ell(x,y,z,[0,-.12,.2],[.57,.82,.6]),.3);
 d=u(d,cap(x,y,z,[.46,-.42,.02],[.1,-.86,.5],.17,.15),.3);          /* jaw */
 d=u(d,ell(x,y,z,[0,-.84,.6],[.17,.13,.15]),.2);                      /* chin */
 d=u(d,ell(x,y,z,[.38,-.12,.5],[.2,.15,.2]),.24);                     /* cheekbone */
 d=u(d,cap(x,y,z,[.1,.2,.75],[.42,.2,.56],.085,.07),.16);             /* brow */
 d=sub(d,ell(x,y,z,[.27,.03,.86],[.17,.11,.15]),.16);                 /* socket */
 d=u(d,ell(x,y,z,[.265,.015,.615],[.15,.115,.13]),.05);               /* closed lid */
 d=sub(d,cap(x,y,z,[.14,-.035,.765],[.27,-.062,.765],.008,.01),.02); d=sub(d,cap(x,y,z,[.27,-.062,.765],[.39,-.025,.71],.01,.008),.02);
 d=u(d,cap(x,y,z,[0,.2,.72],[0,-.2,.95],.05,.085),.12);               /* nose */
 d=u(d,ell(x,y,z,[.08,-.225,.86],[.062,.055,.08]),.06);
 d=sub(d,ell(x,y,z,[0,-.34,.86],[.03,.07,.05]),.06);                  /* philtrum */
 d=u(d,ell(x,y,z,[.06,-.43,.75],[.13,.045,.085]),.06); d=u(d,ell(x,y,z,[0,-.52,.745],[.14,.055,.09]),.06);
 d=sub(d,cap(x,y,z,[0,-.472,.845],[.19,-.475,.75],.01,.004),.03);
 d=sub(d,ell(x,y,z,[0,-.65,.79],[.13,.05,.07]),.1);
 let e=ell(x,y,z,[.71,-.03,-.1],[.09,.25,.16]); e=sub(e,ell(x,y,z,[.835,.0,-.05],[.06,.15,.085]),.05); d=u(d,e,.07);
 d=u(d,cap(x,y,z,[0,-.6,-.2],[0,-2.4,-.42],.4,.44),.22);
 return d}
const W=232,H=176,b=Buffer.alloc(W*H*5+0);let n=0;const o=[0,.05,.05];
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const s=i/W*2*Math.PI,a=s-.55*Math.sin(s),v=j/(H-1),t=Math.PI*(v+.035*Math.sin(2*Math.PI*v)*-1);
 const D=[Math.sin(t)*Math.sin(a),Math.cos(t),Math.sin(t)*Math.cos(a)];let r=2.9;                  /* from outside in, first surface */
 for(let k=0;k<160;k++){const q=sd(o[0]+D[0]*r,o[1]+D[1]*r,o[2]+D[2]*r);if(q<.0004)break;r-=q*.7;if(r<.2)break}
 const P=D.map((c,k)=>o[k]+c*r),h=.004,g=[0,1,2].map(k=>{const A=[...P],B=[...P];A[k]+=h;B[k]-=h;return sd(...A)-sd(...B)}),m=L(...g);
 b.writeUInt16LE(Math.round(r/3*65535),n);g.forEach((c,k)=>b.writeInt8(Math.round(c/m*127),n+2+k));n+=5}
fs.writeFileSync(process.argv[2],b);console.log(b.length);
