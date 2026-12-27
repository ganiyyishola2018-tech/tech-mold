/* Sculpts the seated designer from soft shapes and bakes it to rings/figure.bin.
   Per part: name length+name, vertex count, index count, positions (uint16), indices (uint16). node figure.mjs <out> */
import { writeFileSync } from 'node:fs';
const { min, max, abs, hypot, sin, cos, sqrt } = Math, clamp = (x) => min(1, max(0, x));
const cap = (p, a, b, r, q = r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]; const t = clamp((d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) - (r + (q - r) * t); };
const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]; return (hypot(x, y, z) - 1) * min(...r); };
const join = (k, ...d) => d.reduce((a, b) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * 0.25; });
const cut = (k, a, b) => -join(k, -a, b);
const both = (p, f) => f([abs(p[0]), p[1], p[2]], p[0] < 0 ? -1 : 1);
const fold = (p, k) => k * (sin(p[1] * 46 + sin(p[0] * 21) * 1.6 + p[2] * 12) + 0.6 * sin(p[1] * 27 - p[0] * 33));
const parts = {
  hoodie: [[-0.45, 0.48, -0.3, 0.45, 1.36, 0.46], (p) => {
    const body = join(0.09, ell(p, [0, 0.66, 0], [0.19, 0.16, 0.155]), ell(p, [0, 0.88, 0], [0.18, 0.22, 0.14]), ell(p, [0, 1.04, 0.01], [0.215, 0.14, 0.135]));
    const arms = both(p, (q) => join(0.05, cap(q, [0.205, 1.1, 0.0], [0.315, 0.86, 0.05], 0.075, 0.063), cap(q, [0.315, 0.86, 0.05], [0.155, 0.765, 0.315], 0.063, 0.045)));
    const neck = cap(p, [0, 1.13, 0], [0, 1.18, 0.01], 0.11, 0.088);
    const back = ell(p, [0, 1.17, -0.09], [0.13, 0.07, 0.07]);
    const cuff = both(p, (q) => cap(q, [0.172, 0.774, 0.288], [0.15, 0.763, 0.322], 0.05));
    const pocket = ell(p, [0, 0.76, 0.115], [0.13, 0.085, 0.045]);
    return join(0.012, join(0.05, join(0.06, body, neck, back), arms), cuff, pocket) + fold(p, 0.0032);
  }],
  hands: [[-0.25, 0.68, 0.26, 0.25, 0.84, 0.5], (p) => both(p, (q) => join(0.02, ell(q, [0.125, 0.757, 0.375], [0.042, 0.022, 0.05]), ...[0, 1, 2, 3].map((i) => cap(q, [0.152 - i * 0.019, 0.759, 0.405], [0.146 - i * 0.02, 0.742, 0.452 + (i === 1 || i === 2 ? 0.008 : 0)], 0.0105)), cap(q, [0.1, 0.756, 0.365], [0.078, 0.744, 0.405], 0.012)))],
  trousers: [[-0.36, 0.05, -0.24, 0.36, 0.78, 0.62], (p) => join(0.07, ell(p, [0, 0.58, -0.01], [0.195, 0.115, 0.165]), both(p, (q) => join(0.06, cap(q, [0.1, 0.59, 0.04], [0.175, 0.615, 0.45], 0.1, 0.078), cap(q, [0.175, 0.605, 0.45], [0.165, 0.15, 0.4], 0.077, 0.062)))) + fold([p[1], p[2], p[0]], 0.003)],
  shoes: [[-0.3, -0.02, 0.26, 0.3, 0.18, 0.7], (p) => max(both(p, (q) => join(0.05, ell(q, [0.17, 0.045, 0.5], [0.062, 0.058, 0.135]), ell(q, [0.165, 0.08, 0.405], [0.056, 0.085, 0.075]))), -p[1] + 0.004)],
  soles: [[-0.3, -0.02, 0.26, 0.3, 0.06, 0.7], (p) => both(p, (q) => max(ell([q[0], q[1] * 0.2, q[2]], [0.169, 0, 0.485], [0.07, 0.06, 0.162]), q[1] - 0.03, -q[1] + 0.002))],
  face: [[-0.17, 1.18, -0.1, 0.17, 1.58, 0.28], (p) => {
    const head = join(0.05, ell(p, [0, 1.42, 0.07], [0.098, 0.115, 0.115]), ell(p, [0, 1.345, 0.1], [0.066, 0.068, 0.08]), cap(p, [0, 1.2, 0.02], [0, 1.34, 0.05], 0.056));
    const eyes = both(p, (q) => ell(q, [0.043, 1.415, 0.196], [0.03, 0.021, 0.022]));
    return join(0.014, cut(0.03, head, eyes), cap(p, [0, 1.42, 0.178], [0, 1.378, 0.206], 0.009, 0.0155), ell(p, [0, 1.338, 0.176], [0.03, 0.0075, 0.012]));
  }],
  hair: [[-0.16, 1.3, -0.13, 0.16, 1.6, 0.24], (p) => {
    const cap0 = join(0.03, ell(p, [0, 1.452, 0.052], [0.109, 0.112, 0.121]), ell(p, [0, 1.4, 0.0], [0.096, 0.1, 0.085]));
    const line = join(0.03, ell(p, [0, 1.392, 0.215], [0.092, 0.092, 0.11]), ell(p, [0, 1.33, 0.13], [0.2, 0.066, 0.13]));
    return cut(0.02, cap0, line) + 0.0028 * sin(p[0] * 150) * sin(p[1] * 140 + 1) * sin(p[2] * 150);
  }],
  hood: [[-0.22, 1.02, -0.24, 0.22, 1.33, 0.2], (p) => {
    const roll = join(0.05, ell(p, [0, 1.2, -0.085], [0.15, 0.07, 0.085]), both(p, (q) => cap(q, [0.1, 1.215, -0.05], [0.055, 1.165, 0.1], 0.042, 0.026)), ell(p, [0, 1.12, -0.12], [0.1, 0.09, 0.05]));
    return cut(0.03, roll, ell(p, [0, 1.27, 0.0], [0.085, 0.07, 0.085])) + fold(p, 0.003);
  }],
};
/* surface nets: one vertex in every cell the surface passes through */
function mesh([x0, y0, z0, x1, y1, z1], f, h) {
  const n = [x1 - x0, y1 - y0, z1 - z0].map((d) => Math.ceil(d / h) + 1), id = (i, j, k) => i + n[0] * (j + n[1] * k), v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) v[id(i, j, k)] = f([x0 + i * h, y0 + j * h, z0 + k * h]);
  const at = new Int32Array(v.length).fill(-1), pos = [], ind = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, w = (e >> 1) & 1, a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = w; const b = [...a]; b[ax] = 1;
      const p = v[id(i + a[0], j + a[1], k + a[2])], q = v[id(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; c++;
    }
    if (c) { at[id(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / c) * h, y0 + (j + sy / c) * h, z0 + (k + sz / c) * h); }
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let ax = 0; ax < 3; ax++) {
    const d = [0, 0, 0]; d[ax] = 1; const p = v[id(i, j, k)], q = v[id(i + d[0], j + d[1], k + d[2])];
    if (p < 0 === q < 0) continue;
    const u = [0, 0, 0], w = [0, 0, 0]; u[(ax + 1) % 3] = 1; w[(ax + 2) % 3] = 1;
    const A = at[id(i, j, k)], B = at[id(i - u[0], j - u[1], k - u[2])], C = at[id(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], D = at[id(i - w[0], j - w[1], k - w[2])];
    if (min(A, B, C, D) < 0) continue;
    p < 0 ? ind.push(A, B, C, A, C, D) : ind.push(A, C, B, A, D, C);
  }
  return [pos, ind];
}
const out = [];
for (const [name, [box, f]] of Object.entries(parts)) {
  const [pos, ind] = mesh(box, f, { face: 0.0085, hands: 0.0078, hood: 0.0125, hair: 0.0085, shoes: 0.014, soles: 0.016 }[name] ?? 0.018);
  if (pos.length / 3 > 65535) throw new Error(name);
  const head = Buffer.alloc(16); head.write(name, 0, 'latin1'); head.writeUInt32LE(pos.length / 3, 8); head.writeUInt32LE(ind.length, 12);
  out.push(head, Buffer.from(Uint16Array.from(pos, (x) => Math.round((x + 1) / 3 * 65535)).buffer), Buffer.from(Uint16Array.from(ind).buffer));
  const len = pos.length * 2 + ind.length * 2; if (len % 4) out.push(Buffer.alloc(4 - (len % 4)));
  console.log(name, pos.length / 3, ind.length / 3);
}
writeFileSync(process.argv[2], Buffer.concat(out));
