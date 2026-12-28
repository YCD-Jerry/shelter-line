// A stone of any shape in one skin: said as a distance (how far a point is outside, negative within), and a net drawn over
// the place where it is nothing. Halves, steps, clefts and hollows are then sums and differences of simple bodies, their
// edges are chipped rather than ruled, and light, wear and damp can be asked of the stone itself.
//
//   carve(f, lo, hi, cell, paint)   f(x, y, z) metres outside, true to scale near the skin     lo, hi: [x, y, z] what it lies in
//                                   cell: how wide a mesh is (0.2 for a stone one stands before)     paint(p, n, wear, deep) -> [r, g, b]
//                                   wear 0..1: on an edge that sticks out     deep 0..1: how far in a corner the point lies
//   plane(n, through)               a half space, n pointing out of the stone      body(...planes)  what lies within all of them
import * as THREE from 'three';
const { floor, max, min, hypot, abs } = Math, sm = (t) => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };

export const plane = ([a, b, c], [x, y, z]) => { const l = hypot(a, b, c); a /= l; b /= l; c /= l; return [a, b, c, a * x + b * y + c * z]; };
export const body = (...pl) => (x, y, z) => { let d = -1e9; for (const q of pl) d = max(d, q[0] * x + q[1] * y + q[2] * z - q[3]); return d; };
export const either = (...f) => (x, y, z) => { let d = 1e9; for (const g of f) d = min(d, g(x, y, z)); return d; };
export const without = (f, g) => (x, y, z) => max(f(x, y, z), -g(x, y, z));

const h3 = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - floor(s); };
export function noise(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); }
// the skin of stone that has split and not been worn round: flat pieces that meet in blunt edges, no step and no curve between them.
// size: how wide a piece is; -> about -0.5 .. 0.5
export function facets(x, y, z, size = 1.6) { x /= size; y /= size; z /= size; const s = (x + y + z) / 3, i = floor(x + s), j = floor(y + s), k = floor(z + s), t = (i + j + k) / 6, a = x - i + t, b = y - j + t, c = z - k + t;
  // (which of the six parts of the skewed cube, and how far along each of its three edges)
  const u = a + (a + b + c) / 3, v = b + (a + b + c) / 3, w = c + (a + b + c) / 3, q = [[u, 1, 0, 0], [v, 0, 1, 0], [w, 0, 0, 1]].sort((m, n) => n[0] - m[0]); let p = [i, j, k], o = h3(...p) * (1 - q[0][0]);
  for (let e = 0; e < 3; e++) { p = [p[0] + q[e][1], p[1] + q[e][2], p[2] + q[e][3]]; o += h3(...p) * (q[e][0] - (e < 2 ? q[e + 1][0] : 0)); } return o - 0.5; }

export function carve(f, lo, hi, cell, paint) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  // where every edge of the grid goes through the skin, and which way the skin faces there; a point of the net is then drawn to the
  // place all the skins round it have in common: into the corner, onto the ridge
  const e = 0.03, g = [0, 0, 0], grad = (x, y, z) => { g[0] = f(x + e, y, z) - f(x - e, y, z); g[1] = f(x, y + e, z) - f(x, y - e, z); g[2] = f(x, y, z + e) - f(x, y, z - e); const l = hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; };
  const cut = new Map(), through = (i, j, k, ax) => { const key = at(i, j, k) * 3 + ax; let c = cut.get(key); if (c) return c; const u = D[at(i, j, k)], v = D[at(i + (ax === 0), j + (ax === 1), k + (ax === 2))], t = u / (u - v), p = [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]; p[ax] += t * cell; const w = f(...p); grad(...p); c = [p[0] - g[0] * w, p[1] - g[1] * w, p[2] - g[2] * w, g[0], g[1], g[2]]; cut.set(key, c); return c; };
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], M = [], I = [], edge = new Map(), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], d = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; for (let c = 0; c < 8; c++) { d[c] = D[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (d[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    const S = []; E.forEach(([a, b], n) => { if ((d[a] < 0) !== (d[b] < 0)) S.push(through(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2), n >> 2)); }); let x = 0, y = 0, z = 0; for (const c of S) { x += c[0]; y += c[1]; z += c[2]; } x /= S.length; y /= S.length; z /= S.length; const x0 = x, y0 = y, z0 = z;
    for (let s = 0; s < 14; s++) { let a = 0, b = 0, h = 0; for (const c of S) { const w = c[3] * (c[0] - x) + c[4] * (c[1] - y) + c[5] * (c[2] - z); a += c[3] * w; b += c[4] * w; h += c[5] * w; } const q = 1.5 / S.length; x += a * q; y += b * q; z += h * q; }
    if (hypot(x - x0, y - y0, z - z0) > cell * 0.9) { x = x0; y = y0; z = z0; } let a = 0, b = 0, h = 0; for (const c of S) { a += c[3]; b += c[4]; h += c[5]; } const l = hypot(a, b, h) || 1; M.push(a / l, b / l, h / l); if (l < 0.93 * S.length) edge.set(P.length / 3, S); id[at(i, j, k)] = P.length / 3; P.push(x, y, z); }
  const quad = (a, b, c, e, turn) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (turn) I.push(a, c, b, b, c, e); else I.push(a, b, c, b, e, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[at(i, j, k)] < 0;
    if (o !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !o);
    if (o !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], o);
    if (o !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !o); }
  // on a ridge or in a corner every face keeps its own direction, so that the light breaks there instead of running round
  const own = new Map(), n0 = P.length / 3; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1;
    for (let k = 0; k < 3; k++) { const v = I[t + k], S = edge.get(v); if (!S) continue; let best = S[0], bd = -2; for (const q of S) { const d = (q[3] * x + q[4] * y + q[5] * z) / l; if (d > bd) { bd = d; best = q; } } let m = [0, 0, 0]; for (const q of S) if (q[3] * best[3] + q[4] * best[4] + q[5] * best[5] > 0.9) m = [m[0] + q[3], m[1] + q[4], m[2] + q[5]]; const h = hypot(...m), key = v + ',' + m.map(q => Math.round(q / h * 8)); let o = own.get(key); if (o === undefined) { o = P.length / 3; own.set(key, o); P.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); M.push(m[0] / h, m[1] / h, m[2] / h); edge.set(-o, v); } I[t + k] = o; } }
  // what the stone is like at each point
  const n = P.length / 3, N = new Float32Array(M), C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], o = i < n0 ? i : edge.get(-i), q = [N[o * 3], N[o * 3 + 1], N[o * 3 + 2]], a = cell * 1.3, wear = sm((f(x - q[0] * a, y - q[1] * a, z - q[2] * a) + a) / a * 3.4 - 0.3); let deep = 0; for (const [s, w] of [[0.35, 0.3], [0.9, 0.35], [2, 0.35]]) deep += w * max(0, min(1, 1 - f(x + q[0] * s, y + q[1] * s, z + q[2] * s) / s));
    const c = paint([x, y, z], q, wear, deep); C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setIndex(I); return G;
}
