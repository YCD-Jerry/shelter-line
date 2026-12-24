// A right hand lying on its back on the ground, so big that the line runs over it: shut to a loose fist, then the thumb and the
// fingers let go one after the other, and what is written in it comes to light. Drawn after the film: slim fingers, one skin
// without seams (a single surface grown round the bones), thin lines, flat tones. Hers has three signs in ink; his is empty.
//
//   const h = palm({ whose: 'her', signs: true, way: [[x, z], ...] })     metres of a real hand: S = 280 makes the palm 21 m wide
//     palm up, +x the way the fingers point, +z the side of the thumb, y = 0 the skin; the sleeve goes off toward -x. The road
//     under it lies at y = -UNDER. way: where the line runs over it, in the same metres: skin and cloth are level with y = 0 there
//     look: { skin, red, nail, deep, sleeve, fold } in place of its own colours, for another light than chapter 3's
//   h.userData.open(0..1)                              from the fist to the open hand, the thumb and the index first
//   h.userData.fingers(thumb, index, middle, ring, little)     the same, each on its own: 0 shut, 1 open
//   h.userData.sign(i, seen)                           the ink of sign i, 0..1
import * as THREE from 'three';
import { Ink, limb, drawn, SKIN, EDGE, V } from './ink.js';

const { abs, min, max, cos, sin, exp, hypot, sqrt, floor, PI } = Math, cl = (t) => max(0, min(1, t)), sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const UNDER = 0.0245;
// the fingers, from the thumb's side: [z of the root, length, thickness, how far it leans out, how much it stays bent when open]
const FINGERS = [[0.0290, 0.0735, 0.0076, 0.0, 0], [0.0098, 0.0810, 0.0078, -0.105, 0.8], [-0.0088, 0.0750, 0.0074, -0.20, 1.1], [-0.0260, 0.0590, 0.0064, -0.31, 1.5]];
const ROOT = 0.0945, FIST = [1.30, 1.72, 0.86], REST = [0.09, 0.16, 0.10], JOINT = [0, 0.49, 0.77];
const THUMB = [V(0.016, -0.0110, 0.021), V(0.049, -0.0095, 0.0405), V(0.0745, -0.0080, 0.0560), V(0.0985, -0.0070, 0.0640)], SHUT = [V(0.90, 0.34, 0.32), V(0.95, 0.28, 0.06), V(0.96, 0.10, -0.10)];
// three signs, every stroke as points [across, down] of a square
const SIGNS = [
  [[[0.02, 0.27], [0.34, 0.25], [0.70, 0.21], [1.00, 0.16]], [[0.60, 0.00], [0.59, 0.22], [0.61, 0.46], [0.52, 0.63], [0.36, 0.60], [0.37, 0.44], [0.52, 0.41], [0.62, 0.55], [0.57, 0.78], [0.36, 1.03]]],
  [[[0.12, 0.25], [0.46, 0.20], [0.86, 0.08]], [[0.08, 0.47], [0.48, 0.41], [0.93, 0.27]], [[0.34, -0.03], [0.50, 0.30], [0.79, 0.66]], [[0.27, 0.65], [0.17, 0.83], [0.38, 0.99], [0.80, 0.95]]],
  [[[0.00, 0.30], [0.30, 0.27], [0.62, 0.17]], [[0.37, 0.00], [0.27, 0.46], [0.02, 0.99]], [[0.48, 0.54], [0.70, 0.47], [0.92, 0.50]], [[0.44, 0.74], [0.50, 0.93], [0.97, 0.90]], [[0.76, 0.04], [0.83, 0.20]], [[0.95, -0.03], [1.01, 0.13]]]];
export const PLACES = [[0.0355, 0.0090, 0.0215, 0.0225, 1.16], [0.0490, -0.0168, 0.0200, 0.0210, 1.26], [0.0800, -0.0172, 0.0215, 0.0215, 1.10]];      // [x, z, wide, high, how far it is turned from upright toward the wrist]: no two alike
const LOOKS = { her: { skin: [0xd2b8ae, 0xe2c8bc], deep: 0x5d3f58, sleeve: [0xb2cad6, 0xc4dbe4], fold: 0x4a6690, cuff: 0.044, big: 1, fat: 1 }, his: { skin: [0xa88a86, 0xcfa997], deep: 0x54384a, sleeve: [0x2a3450, 0x3e4e74], fold: 0x151c30, cuff: 0.030, big: 1.08, fat: 1.12 } };

// ---- how far a point is from the skin: bones with flesh round them, melted into each other
const cone = (a, b, ra, rb) => { const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, l = ux * ux + uy * uy + uz * uz; return (x, y, z) => { const px = x - a.x, py = y - a.y, pz = z - a.z, t = cl((px * ux + py * uy + pz * uz) / l); return hypot(px - ux * t, py - uy * t, pz - uz * t) - mix(ra, rb, t); }; };
const melt = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * 0.25; };
function body(fat) {
  const F = FINGERS.map(([z, l, r0, lean]) => { const r = r0 * fat, d = V(cos(lean), 0, sin(lean)), p = (s, y = -r * 1.02) => V(ROOT, y, z).addScaledVector(d, s), end = l - r * 0.74;
    return [cone(p(-0.004), p(0.47 * l), r * 1.06, r * 0.97), cone(p(0.47 * l), p(0.76 * l), r * 0.99, r * 0.88), cone(p(0.76 * l), p(end), r * 0.90, r * 0.70)]; });
  const bone = FINGERS.map(([z], i) => cone(V(0.002, -0.0138, [0.0105, 0.004, -0.004, -0.0105][i]), V(ROOT - 0.005, -0.0118, z), 0.0112 * fat, 0.0102 * fat));
  const more = [cone(V(0.020, -0.0125, 0.0205), V(0.047, -0.0100, 0.0350), 0.0128 * fat, 0.0118 * fat), cone(V(0.014, -0.0125, -0.0195), V(0.056, -0.0125, -0.0270), 0.0112 * fat, 0.0105 * fat), cone(V(-0.090, -0.0140, 0.0070), V(0.004, -0.0135, 0.0078), 0.0116 * fat, 0.0114 * fat), cone(V(-0.090, -0.0140, -0.0070), V(0.004, -0.0135, -0.0078), 0.0116 * fat, 0.0114 * fat)];
  const T = [cone(THUMB[0], THUMB[1], 0.0120 * fat, 0.0104 * fat), cone(THUMB[1], THUMB[2], 0.0098 * fat, 0.0080 * fat), cone(THUMB[2], THUMB[3], 0.0084 * fat, 0.0058 * fat)];
  const finger = (i, x, y, z) => { const f = F[i]; return melt(melt(f[0](x, y, z), f[1](x, y, z), 0.004), f[2](x, y, z), 0.004); }, thumb = (x, y, z) => melt(melt(T[0](x, y, z), T[1](x, y, z), 0.008), T[2](x, y, z), 0.005);
  return { finger, thumb, all(x, y, z) { let d = 9; for (const f of bone) d = melt(d, f(x, y, z), 0.010); for (const f of more) d = melt(d, f(x, y, z), 0.013); let g = 9; if (x > 0.07) for (let i = 0; i < 4; i++) g = melt(g, finger(i, x, y, z), 0.0024); return melt(melt(d, g, 0.007), thumb(x, y, z), 0.012); } };
}
// the surface where f is 0, as a mesh of quads (one point in every cell the skin runs through)
function grow(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [A, B, C] = n, D = new Float32Array(A * B * C).fill(1), at = (i, j, k) => (i * B + j) * C + k, G = 4;
  for (let i = 0; i < A; i += G) for (let j = 0; j < B; j += G) for (let k = 0; k < C; k += G) { const m = f(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h); if (abs(m) < h * 4.2) { for (let a = i; a < min(A, i + G); a++) for (let b = j; b < min(B, j + G); b++) for (let c = k; c < min(C, k + G); c++) D[at(a, b, c)] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); } else if (m < 0) for (let a = i; a < min(A, i + G); a++) for (let b = j; b < min(B, j + G); b++) for (let c = k; c < min(C, k + G); c++) D[at(a, b, c)] = -1; }
  const P = [], I = [], id = new Int32Array(A * B * C).fill(-1), E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], v = new Float32Array(8);
  for (let i = 0; i < A - 1; i++) for (let j = 0; j < B - 1; j++) for (let k = 0; k < C - 1; k++) { let s = 0; for (let q = 0; q < 8; q++) { v[q] = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) s++; } if (!s || s === 8) continue; let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); m++; } id[at(i, j, k)] = P.length; P.push([lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h]); }
  const quad = (a, b, c, d, turn) => { if (min(a, b, c, d) < 0) return; if (turn) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let i = 1; i < A - 1; i++) for (let j = 1; j < B - 1; j++) for (let k = 1; k < C - 1; k++) { const s = D[at(i, j, k)] < 0; if (s !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s); if (s !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  return { P, I };
}

export function palm({ whose = 'her', signs = true, way = [], look = {} } = {}) {
  const K = { ...LOOKS[whose], ...look }, b = new Ink(), H = body(K.fat); b.belongs = [];
  const off = (x, z) => { let d = 1; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], ux = bx - ax, uz = bz - az, t = cl(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)); d = min(d, hypot(x - ax - ux * t, z - az - uz * t)); } return d; }, level = (x, z) => 1 - sm((off(x, z) - 0.0030) / 0.0085);
  // how high the skin lies of itself, and how much of that is taken away under the line
  const own = (x, z) => { let y = 0.012; for (let i = 0; i < 40 && y > -0.03; i++) { const d = H.all(x, y, z); if (d < 0.00004) return y; y -= max(0.00008, d * 0.9); } return -0.03; }, cell = 0.0015, seen = new Map(), at0 = (i, k) => { const q = i * 4096 + k; let v = seen.get(q); if (v === undefined) seen.set(q, v = own(i * cell, k * cell)); return v; };
  const skinY = (x, z) => { const u = x / cell, w = z / cell, i = floor(u), k = floor(w), s = u - i, t = w - k; return mix(mix(at0(i, k), at0(i + 1, k), s), mix(at0(i, k + 1), at0(i + 1, k + 1), s), t); }, sunk = (x, z) => { const l = level(x, z) * (1 - sm((x - 0.088) / 0.016)) * sm((x + 0.080) / 0.008); if (l <= 0) return 0; const y = skinY(x, z); return y < -0.012 ? 0 : (y + 0.0004) * l; }, top = (x, z) => skinY(x, z) - sunk(x, z);
  const f = (x, y, z) => H.all(x, y + (y > -0.012 ? sunk(x, z) * sm((y + 0.012) / 0.006) : 0), z);
  const M = grow(f, [-0.062, -0.034, -0.062], [0.186, 0.012, 0.082], 0.0014), base = b.P.length / 3, hue = (h) => new THREE.Color(h), S0 = K.skin.map(hue), red = (K.red || [0xb07f92, 0xe0a8a8]).map(hue), W4 = [];
  for (const [x, y, z] of M.P) { const e = 0.0005, n = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); b.P.push(x, y, z); b.N.push(n.x, n.y, n.z); b.O.push(n.x, n.y, n.z);
    let tip = 0; FINGERS.forEach(([fz, l, , lean]) => { const q = V(ROOT + cos(lean) * l, y, fz + sin(lean) * l); tip = max(tip, 1 - sm((hypot(x - q.x, z - q.z) - 0.006) / 0.012)); }); tip = max(tip, 1 - sm((hypot(x - THUMB[3].x, z - THUMB[3].z) - 0.006) / 0.012)); const c = S0.map((s, i) => s.clone().lerp(red[i], 0.55 * tip)); b.C.push(c[0].r, c[0].g, c[0].b); b.L.push(c[1].r, c[1].g, c[1].b); const d = hue(K.deep); b.E.push(d.r * 0.35, d.g * 0.35, d.b * 0.35); b.W.push(0, 0); b.belongs.push(''); W4.push(hold(H, x, y, z, K.fat)); }
  for (const i of M.I) b.I.push(base + i);
  // ribbons on the skin: creases, scrapes, writing. even: as wide from end to end as a pen makes it
  const ribbon = (o, P, w, { lift = 0.00022, n = 18, even = false } = {}) => { const C = new THREE.CatmullRomCurve3(P.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), a0 = o.P.length / 3, Q = []; for (let i = 0; i <= n; i++) Q.push(C.getPoint(i / n)); for (let i = 0; i <= n; i++) { const d = V().subVectors(Q[min(n, i + 1)], Q[max(0, i - 1)]).normalize(), t = i / n, L = C.getLength(), s0 = min(t, 1 - t) * L / (w * 0.5), h = w * (even ? (s0 >= 1 ? 1 : sqrt(max(0.10, 1 - (1 - s0) ** 2))) : Math.pow(sin(PI * (0.05 + 0.9 * t)), 0.7)) / 2; for (const s of [-1, 1]) { const x = Q[i].x - d.z * h * s, z = Q[i].z + d.x * h * s; o.P.push(x, top(x, z) + lift, z); } } for (let i = 0; i < n; i++) { const a = a0 + i * 2; o.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  const lay = (o, col) => { const a0 = b.P.length / 3, c = hue(col); for (let i = 0; i < o.P.length; i += 3) { b.P.push(o.P[i], o.P[i + 1], o.P[i + 2]); b.N.push(0, 1, 0); b.O.push(0, 0, 0); b.E.push(0, 0, 0); b.C.push(c.r, c.g, c.b); b.L.push(c.r, c.g, c.b); b.W.push(0, 0); b.belongs.push(''); W4.push(hold(H, o.P[i], o.P[i + 1], o.P[i + 2], K.fat)); } for (let i = 0; i < o.I.length; i += 3) b.J.push(a0 + o.I[i], a0 + o.I[i + 1], a0 + o.I[i + 2], a0 + o.I[i], a0 + o.I[i + 2], a0 + o.I[i + 1]); };
  const crease = { P: [], I: [] }; for (const [P, w] of [
    [[[0.080, 0.0350], [0.074, 0.018], [0.064, 0.002], [0.052, -0.014]], 0.00042], [[[0.0765, 0.0355], [0.064, 0.0250], [0.049, 0.0175], [0.030, 0.0130], [0.014, 0.0120]], 0.00050], [[[0.0885, 0.016], [0.0815, 0.002], [0.0790, -0.010]], 0.00038],
    [[[0.0010, -0.0190], [0.0030, -0.004], [0.0015, 0.0150]], 0.00046], [[[0.058, 0.0440], [0.0560, 0.0490]], 0.0004], [[[0.0705, 0.0485], [0.0675, 0.0570]], 0.0004]]) ribbon(crease, P, w, { n: 22 });
  FINGERS.forEach(([z, l, r, lean], i) => { for (const [s, k] of [[0.006, 0.8], [0.475 * l, 0.55], [0.505 * l, 0.42], [0.765 * l, 0.55]]) { const q = [ROOT + cos(lean) * s, z + sin(lean) * s], h = r * k; ribbon(crease, [[q[0] - sin(lean) * -h, q[1] - cos(lean) * h], [q[0] + 0.0004, q[1]], [q[0] + sin(lean) * -h, q[1] + cos(lean) * h]], 0.00036, { n: 6 }); } });
  lay(crease, K.deep);
  if (whose === 'her') { const s = { P: [], I: [] }; for (const [x0, z0, n] of [[0.022, 0.0300, 6], [0.026, -0.0290, 6]]) for (let i = 0; i < n; i++) { const x = x0 + i * 0.0026, l = 0.0022 + 0.0016 * ((i * 7) % 3) / 2; ribbon(s, [[x, z0 - l], [x + 0.0022, z0 + l * 0.8]], 0.00055, { n: 5 }); } lay(s, 0xd8646c); }       // (grazed, only a little)
  // the nails, on the under side: seen while the hand is shut
  FINGERS.forEach(([z, l, r0, lean]) => { const r = r0 * K.fat, d = V(cos(lean), 0, sin(lean)), e = V(-sin(lean), 0, cos(lean)), nail = (u, v) => { const a = (u - 0.5) * 2, s = mix(l * 0.845, l * 1.004 - 0.0018 * a * a, v), q = V(ROOT, 0, z).addScaledVector(d, s).addScaledVector(e, a * r * 0.56), y0 = -r * 2.1; let y = y0; for (let k = 0; k < 14; k++) y += max(0, H.finger(FINGERS.findIndex(g => g[0] === z), q.x, y, q.z)) * 0.95; q.y = min(y, -r * 1.02) - 0.00025; return q; }, n0 = b.belongs.length; b.as('', () => { b.surf(nail, 7, 6, { col: K.nail || [0xa884a8, 0xcfaac4], wrap: false, out: V(0, -1, 0), line: false }); b.line(nail, [[0.02, 0.96], [0.03, 0.4], [0.16, 0.04], [0.5, 0.0], [0.84, 0.04], [0.97, 0.4], [0.98, 0.96]], 0.00034, { col: K.deep, lift: 0.0002, n: 18, blunt: true }); }); for (let k = n0; k < b.belongs.length; k++) W4.push(hold(H, b.P[k * 3], b.P[k * 3 + 1], b.P[k * 3 + 2], K.fat)); });
  // the sleeve: a buttoned cuff, then loose cloth, off toward -x. It lies level where the line comes over it
  { const n0 = b.belongs.length, t0 = K.cuff, fl = (g) => (u, v) => { const q = g(u, v); if (q.y > -0.014) q.y = mix(q.y, -0.0006, level(q.x, q.z) * sm((q.x + 0.086) / 0.010) * sm((q.y + 0.014) / 0.006)); return q; }, up = V(0, 1, 0), k = K.fat;
    const cuff = fl(limb([V(-t0 + 0.004, -0.0118, 0), V(-t0 - 0.018, -0.0120, 0), V(-t0 - 0.040, -0.0120, 0.001)], [[0, 0.0262 * k, 0.0128 * k], [0.05, 0.0278 * k, 0.0142 * k], [0.5, 0.0290 * k, 0.0148 * k], [1, 0.0290 * k, 0.0146 * k]], up, 10)), arm = fl(limb([V(-t0 - 0.036, -0.0115, 0.001), V(-t0 - 0.060, -0.0105, 0.002), V(-t0 - 0.12, -0.0085, 0.006), V(-t0 - 0.22, -0.006, 0.010), V(-t0 - 0.42, -0.002, 0.006)], [[0, 0.0280 * k, 0.0142 * k], [0.05, 0.0335 * k, 0.0170 * k], [0.16, 0.0355 * k, 0.0186 * k], [0.4, 0.0370 * k, 0.0205 * k], [1, 0.0460 * k, 0.026 * k]], up, 26));
    b.as('', () => { b.surf(cuff, 40, 14, { col: K.sleeve }); b.surf(arm, 44, 40, { col: K.sleeve }); const ln = (F, P, w) => b.line(F, P, w, { col: K.fold, lift: 0.0003, n: 14 });
      ln(cuff, [[0.02, 0.93], [0.25, 0.94], [0.48, 0.93]], 0.00036); for (const [P, w] of [[[[0.36, 0.03], [0.34, 0.08], [0.38, 0.15]], 0.0011], [[[0.12, 0.02], [0.14, 0.09], [0.10, 0.20], [0.12, 0.30]], 0.0016], [[[0.30, 0.02], [0.27, 0.10], [0.31, 0.22], [0.36, 0.34]], 0.0007], [[[0.42, 0.24], [0.36, 0.36], [0.33, 0.52]], 0.0020], [[[0.18, 0.34], [0.12, 0.48], [0.14, 0.66]], 0.0014], [[[0.40, 0.60], [0.33, 0.74], [0.36, 0.92]], 0.0018]]) ln(arm, P, w); });
    for (let i = n0; i < b.belongs.length; i++) W4.push([[0, 1]]); }
  // ---- the joints: every finger three, the thumb three
  const g = b.geometry(), bones = [new THREE.Bone()], inv = [new THREE.Matrix4()], fj = [], idx = new Uint16Array(W4.length * 4), wgt = new Float32Array(W4.length * 4);
  const joint = (o, parent) => { const q = new THREE.Bone(); q.position.copy(o).sub(parent ? parent.userData.o : V()); q.userData.o = o.clone(); (parent || bones[0]).add(q); bones.push(q); inv.push(new THREE.Matrix4().makeTranslation(-o.x, -o.y, -o.z)); return q; };
  FINGERS.forEach(([z, l, r, lean]) => { const d = V(cos(lean), 0, sin(lean)); let p = null; fj.push(JOINT.map(t => (p = joint(V(ROOT, -r * K.fat * 1.02, z).addScaledVector(d, t * l), p)))); }); let tp = null; const tj = [0, 1, 2].map(i => (tp = joint(THUMB[i], tp)));
  W4.forEach((w, k) => { const q = w.sort((p, r) => r[1] - p[1]).slice(0, 4), s = q.reduce((a, c) => a + c[1], 0) || 1; q.forEach(([j, v], i) => { idx[k * 4 + i] = j; wgt[k * 4 + i] = v / s; }); });
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wgt, 4)); g.boundingBox = new THREE.Box3(V(-0.5, -0.06, -0.09), V(0.21, 0.12, 0.12)); g.boundingSphere = new THREE.Sphere(V(-0.13, 0, 0), 0.40);
  const sk = new THREE.Skeleton(bones, inv), o = drawn(g, whose + ' hand', SKIN('palm', { program: 'palm', colour: 'lit_ = lit_ * all_ / max(glow_ * 0.85 + key_ * 0.42, vec3(0.001));' }), sk); for (const m of o.children) { m.frustumCulled = false; m.receiveShadow = m.castShadow = false; } o.children[0].castShadow = true; o.children[1].material = EDGE('palm', { program: 'palm', line: 0.0003 });
  const tq = []; { let R = new THREE.Quaternion(); SHUT.forEach((to, i) => { const q = new THREE.Quaternion().setFromUnitVectors(V().subVectors(THUMB[i + 1], THUMB[i]).normalize(), to.clone().normalize()); tq.push(R.clone().invert().multiply(q)); R = q; }); }
  const none = new THREE.Quaternion(), ax = V();
  // a finger lets go from its tip: the tip is off the skin before the root moves far
  o.userData.fingers = (t, ...k) => { FINGERS.forEach(([, , , lean, rest], i) => { const e = cl(k[i]); fj[i].forEach((q, j) => { q.quaternion.setFromAxisAngle(ax.set(-sin(lean), 0, cos(lean)), mix(FIST[j] + [0, 0.03, -0.03, -0.10][i], REST[j] * rest, sm(e * 1.35 - 0.12 * (2 - j)))); }); }); const e = sm(t); tj.forEach((q, j) => q.quaternion.copy(tq[j]).slerp(none, e)); bones[0].updateMatrixWorld(true); };
  o.userData.open = (k) => o.userData.fingers(k / 0.5, k / 0.6, (k - 0.15) / 0.65, (k - 0.28) / 0.66, (k - 0.34) / 0.66); o.userData.light = () => {};      // (there is no warm light in it any more; who still asks for one gets none)
  o.userData.top = top; o.userData.open(0);
  // ---- the writing: a pen in a hurry, every stroke as thick as the last
  const pens = []; if (signs) SIGNS.forEach((S, i) => { const [cx, cz, w, h, turn] = PLACES[i], ux = -sin(turn), uz = cos(turn), q = { P: [], I: [] }; for (const P of S) ribbon(q, P.map(([x, y]) => { const a = (x - 0.5) * w, d = (0.5 - y) * h; return [cx + d * ux - a * uz, cz + d * uz + a * ux]; }), 0.00165, { lift: 0.0004, n: P.length > 5 ? 44 : 18, even: true });
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); gg.setIndex(q.I); const m = new THREE.MeshBasicMaterial({ color: 0x07060c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.fog = false; const s = new THREE.Mesh(gg, m); s.name = 'what is written there'; o.add(s); pens.push(m); });
  o.userData.sign = (i, k) => { if (pens[i]) pens[i].opacity = 0.94 * k; };
  o.scale.setScalar(K.big); return o;
}
// which joints a point of the skin follows: [[joint, how much], ...]
function hold(H, x, y, z, fat) {
  const dt = H.thumb(x, y, z), df = FINGERS.map((_, i) => H.finger(i, x, y, z)), out = [], add = (first, s, at, w, k) => { const t = at.map(a => sm((s - a + w) / (2 * w))), W = [1 - t[0], t[0] - t[1], t[1] - t[2], t[2]]; W.forEach((v, j) => { if (v * k > 0.002) { const n = j ? first + j - 1 : 0, was = out.find(q => q[0] === n); if (was) was[1] += v * k; else out.push([n, v * k]); } }); };
  const D = V().subVectors(THUMB[3], THUMB[0]).normalize(), st = V(x, y, z).sub(THUMB[0]).dot(D), near = min(...df); if (dt < near && x < 0.12 && z > 0.018) { const k = sm(1 - (dt - 0.0005) / 0.010); add(13, st, [0, 1, 2].map(i => V().subVectors(THUMB[i], THUMB[0]).dot(D)), 0.010, 1); if (k < 1) { for (const q of out) if (q[0]) q[1] *= k; const s = out.reduce((a, q) => a + q[1], 0), w = out.find(q => !q[0]); if (w) w[1] += 1 - s; else out.push([0, 1 - s]); } return out; }
  const w = df.map(d => exp(-(d - near) / 0.0009)), s = w.reduce((a, c) => a + c, 0); FINGERS.forEach(([fz, l, , lean], i) => { if (w[i] / s > 0.01) add(1 + i * 3, (x - ROOT) * cos(lean) + (z - fz) * sin(lean), JOINT.map(t => t * l), 0.0055, w[i] / s); }); return out.length ? out : [[0, 1]];
}
