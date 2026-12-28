// A rock face close by: big blocks, each broken off flat, with the joints between them, lying in beds that all dip the same
// way; the upper ones stand back and leave ledges, and grass grows on what is level. It follows a bank of the way, or any line.
//
//   crag(W, (b) => L.bank(b, -15.6), b0, b1, { h: 10, stone: 'grey' })     the foot of the face, 15.6 m left of the way
//     at(b)    { x, z, ry }: where the foot is, ry looking along the line; the face leans away from the way (side -1: it stands left of it)
//     h        how high, a number or (b) => metres        lean   metres it goes back for every metre up        block   how big the blocks are, metres
//     stone    'grey' by a lake or a road   'ochre' bare earth and rock   'brown' a crater's rim   'dark' wet, in a gorge
//     dip      how steeply the beds lie (0.16)      back   how far the turf on top runs back      green  0..1 what grows on it     scree   blocks at its foot
//     ground   (x, z) => y under the foot       skip   (b) => true where there is none        solid  false where nobody comes near
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import { rockFinish } from 'models/rocks.js';
import { makeGrassTuft, makeBush } from 'models/plants.js';
import { rng, smooth, clamp, wave, PI } from './land.js';

export const STONES = {
  grey: { rock: [0xb4b2ae, 0x9a9a9c, 0xc6beb0, 0xa8a49e], crack: 0x2c2c34, moss: 0x5f7a3c, turf: [0x5d7f38, 0x86a44c] },
  ochre: { rock: [0xd8ac78, 0xc49262, 0xe6c190, 0xb9895e], crack: 0x4a2c26, moss: 0x7d8440, turf: [0x7d8a44, 0xa8ac5c] },
  brown: { rock: [0xb08a72, 0x9c7664, 0xc8a084, 0x8e6c60], crack: 0x3a2228, moss: 0x7c7348, turf: [0x84804a, 0xa89a62] },
  dark: { rock: [0x8a9096, 0x747b84, 0x9a9c98, 0x7e8488], crack: 0x1c2028, moss: 0x46683c, turf: [0x44683a, 0x6a8a48] },
};
const rockMat = (s) => once('crag' + s, () => rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), { dust: STONES[s].moss, dustK: 0.35, crack: STONES[s].crack, bump: 0.8, size: 5, low: 1.3, gain: 1.12 }));

// keep the part of a polygon where a x + b y <= c
const cut = (poly, a, b, c) => { const out = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], p = A[0] * a + A[1] * b - c, q = B[0] * a + B[1] * b - c; if (p <= 0) out.push(A); if (p < 0 !== q < 0 && p !== q) { const t = p / (p - q); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } return out; };
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };

// the face laid flat: s along it, y up. Returns the blocks: { q: four corners, d: how far it stands out, ... }
function blocks(total, H, r, { block, dip }) {
  const out = [], split = (q, d, n, bed) => {
    const [a, b, c, e] = q, w = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - e[0], c[1] - e[1])) / 2, h = (Math.hypot(e[0] - a[0], e[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 2, big = block * block * (0.45 + 1.5 * r() * r()) * (r() < 0.16 ? 2.6 : 1);
    if (n > 7 || w * h < big && w < 2.6 * h && h < 2.4 * w) { out.push({ q, d, bed }); return; }
    const L = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], t = 0.32 + 0.36 * r(), j = (r() - 0.5) * 0.16;
    if (w > h * (0.75 + 0.7 * r())) { const m = L(a, b, t + j), o = L(e, c, t - j), k = (r() - 0.5) * 0.7; split([a, m, o, e], d + k, n + 1, bed); split([m, b, c, o], d - k * 0.7, n + 1, bed); }
    else { const m = L(a, e, t + j * 0.5), o = L(b, c, t - j * 0.5), k = r(), ledge = k > 0.55 ? 0.35 + 0.9 * (k - 0.55) / 0.45 : k < 0.14 ? -0.4 : 0.08; split([a, b, o, m], d + ledge * 0.4, n + 1, bed); split([m, o, c, e], d - ledge * 0.6, n + 1, bed + 1); } };
  // the great joints: columns of the wall that come forward and stand back
  let s = 0, x0 = 0, last = 0; while (s < total - 0.1) { const w = Math.min(total - s, 5 + 9 * r()), e = total - s - w < 4 ? total : s + w, x1 = e === total ? 0 : (r() - 0.5) * 0.26; let d = (r() - 0.5) * 2.6; if (Math.abs(d - last) < 0.6) d = last + (d < last ? -0.7 : 0.7); d = clamp(d, -1.3, 1.3); last = d; const T = H + 3, low = -1.2 - dip * 14; split([[s + x0 * low, low], [e + x1 * low, low + dip * w], [e + x1 * T, T + dip * w], [s + x0 * T, T]], d, 0, 0); x0 = x1; s = e; }
  return out;
}

export function crag(W, at, b0, b1, { h = 9, lean = 0.2, block = 2.6, dip = 0.16, stone = 'grey', side = -1, back = 4, green = 0.6, scree = 0.6, ground = null, skip = () => false, tint = null, seed = 5, shadow = false, solid = true, name = 'crag' } = {}) {
  const r = rng(seed * 31 + 7), S = STONES[stone], N = Math.ceil((b1 - b0) / 0.05), pts = []; let s = 0; for (let i = 0; i <= N; i++) { const b = b0 + (b1 - b0) * i / N, q = at(b); if (i) s += Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z); pts.push({ b, s, x: q.x, z: q.z, ry: q.ry }); }
  const total = s, find = (u) => { let a = 0, c = pts.length - 1; while (c - a > 1) { const m = (a + c) >> 1; pts[m].s <= u ? a = m : c = m; } const p = pts[a], q = pts[c], k = (u - p.s) / (q.s - p.s || 1), t = clamp(k, 0, 1), o = { b: p.b + (q.b - p.b) * t, x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, ry: p.ry + (q.ry - p.ry) * t }; return o; };
  const hAt = typeof h === 'function' ? h : (b) => h * (0.86 + 0.28 * wave(b * 4, seed, 0.13, 2)), H = Math.max(...pts.map(p => hAt(p.b)));
  const n = Math.max(1, Math.round(total / 26)), parts = Array.from({ length: n }, (_, i) => ({ mid: find((i + 0.5) * total / n), P: [], C: [] })), part = (u) => parts[clamp(Math.floor(u / total * n), 0, n - 1)];
  // from the flat to the place: d metres out toward the way
  const place = (u, y, d) => { const q = find(u), o = side * (y * lean - d); return [q.x - Math.cos(q.ry) * o, y + (ground ? ground(q.x, q.z) : 0), q.z + Math.sin(q.ry) * o]; };
  const R = S.rock.map(c => new THREE.Color(c)), CR = new THREE.Color(S.crack), MOSS = new THREE.Color(S.moss), WHITE = new THREE.Color(1, 1, 1), c = new THREE.Color(), e = new THREE.Color(); let here;
  const tri = (a, b, d, ca, cb, cd) => { if (side > 0) [b, d, cb, cd] = [d, b, cd, cb]; const m = here.mid; for (const [p, k] of [[a, ca], [b, cb], [d, cd]]) { here.P.push(p[0] - m.x, p[1], p[2] - m.z); here.C.push(k.r, k.g, k.b); } };
  const tufts = [], shrubs = [];
  for (const B of blocks(total, H, r, { block, dip })) {
    const bx = [(B.q[0][0] + B.q[1][0] + B.q[2][0] + B.q[3][0]) / 4, (B.q[0][1] + B.q[1][1] + B.q[2][1] + B.q[3][1]) / 4], v = [r(), r(), r(), r(), r(), r(), r(), r()], q0 = find(clamp(bx[0], 0, total)); if (skip(q0.b)) continue;
    const top = hAt(q0.b) + (v[0] - 0.5) * 1.1, whole = cut(cut(cut(cut(B.q, 0, 1, top), 0, -1, 0.5), 1, 0, total), -1, 0, 0); if (whole.length < 3 || area(whole) < 0.05) continue; here = part(bx[0]);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of whole) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, g = y1 - y0, m = Math.min(w, g), slope = (B.q[1][1] - B.q[0][1]) / (B.q[1][0] - B.q[0][0] || 1);
    // a block is what several cuts have left: [d at the middle, slope along, slope up]; the lowest of them at a spot is the stone's face there
    const d = B.d + (v[1] - 0.5) * 0.4, F = [[d, (v[2] - 0.5) * 0.36, (v[3] - 0.5) * 0.26]], bevel = (nx, ny, reach, drop, steep) => { const l = Math.hypot(nx, ny); nx /= l; ny /= l; const k = steep, far = Math.abs(nx) * w / 2 + Math.abs(ny) * g / 2; F.push([d + k * (far - reach), -k * nx, -k * ny]); };
    bevel(-slope, 1, Math.min(0.5 + 0.5 * v[4], g * 0.3), 0, 0.9 + 1.3 * v[5]);                                  // worn off above
    if (g > 0.9) bevel(slope, -1, Math.min(0.22 + 0.3 * v[6], g * 0.2), 0, 1.5);                                 // and hollow below
    bevel(1, 0.12, Math.min(0.10 + 0.4 * v[7] * v[7], w * 0.22), 0, 1.4); bevel(-1, 0.1, Math.min(0.10 + 0.4 * v[4] * v[4], w * 0.22), 0, 1.4);
    if (m > 1.2) { bevel(v[5] < 0.5 ? 1 : -1, 0.7 + v[2], m * (0.22 + 0.26 * v[3]), 0, 0.55 + 0.6 * v[6]); if (v[1] > 0.45) bevel(v[5] < 0.5 ? -1 : 1, v[7] < 0.6 ? 0.8 : -0.9, m * (0.15 + 0.2 * v[2]), 0, 0.8); }
    // a broken face: two flat pieces meeting in an edge
    if (w > 2.4 && v[6] > 0.35) F.push([d + 0.06, (v[2] < 0.5 ? 1 : -1) * (0.18 + 0.25 * v[3]), 0.08]);
    const on = (f, x, y) => f[0] + f[1] * (x - cx) + f[2] * (y - cy), least = (x, y) => { let k = 1e9; for (const f of F) k = Math.min(k, on(f, x, y)); return k; };
    const wet = smooth((wave(bx[0] * 1.3, 4, 0.33, seed) - 0.62) * 5), up = clamp(cy / top), mossy = green * smooth((wave(bx[0], cy * 1.6, 0.31, 3 + seed) - 0.42) * 4) * (0.35 + 0.65 * Math.max(smooth((0.25 - up) * 4), smooth((up - 0.7) * 3))); c.copy(R[Math.floor(v[0] * 0.999 * R.length)]).lerp(R[(B.bed * 2 + 1) % R.length], 0.45).multiplyScalar(0.86 + 0.24 * v[1]); if (tint) tint(c, q0.b, cy); c.lerp(CR, 0.34 * wet);
    const deep = -2.6;
    F.forEach((f, i) => { let p = whole; for (let j = 0; j < F.length && p.length > 2; j++) if (j !== i) p = cut(p, f[1] - F[j][1], f[2] - F[j][2], F[j][0] - f[0] + (f[1] - F[j][1]) * cx + (f[2] - F[j][2]) * cy); if (p.length < 3 || area(p) < 0.004) return;
      const sky = i === 1 ? 1.14 : i === 2 ? 0.74 : 1, green_ = i === 1 ? mossy * 0.95 : mossy * 0.4, V = p.map(([x, y]) => place(x, y, on(f, x, y))), rim = p.map(([x, y]) => { let k = 9; for (let j = 0; j < whole.length; j++) { const A = whole[j], Z = whole[(j + 1) % whole.length], l = Math.hypot(Z[0] - A[0], Z[1] - A[1]); if (l > 1e-6) k = Math.min(k, Math.abs((Z[0] - A[0]) * (y - A[1]) - (Z[1] - A[1]) * (x - A[0])) / l); } return k; }), K = rim.map(k => c.clone().lerp(MOSS, green_).multiplyScalar(sky * (0.68 + 0.36 * smooth(k / 0.3))));
      for (let j = 1; j < p.length - 1; j++) tri(V[0], V[j], V[j + 1], K[0], K[j], K[j + 1]);
      if (i === 1 && cy > 0.8 && y1 < top - 0.4) { const A = area(p) * f[2] * -1; if (A > 0.5 && r() < green * 1.15) { const k = Math.floor(r() * p.length), P0 = p[k], P1 = p[(k + 1) % p.length], x = (P0[0] + P1[0] + cx * 2) / 4, y = Math.max(...p.map(t => t[1])) - 0.12, o = place(x, y, on(f, x, y)); (A > 1.5 && r() < 0.4 ? shrubs : tufts).push([o[0], o[1] - 0.05, o[2], r() * 6.28, A > 1.5 ? 0.5 + 0.4 * r() : 0.8 + 0.8 * r()]); } }
      // where the block ends, its side goes back into the wall
      for (let j = 0; j < p.length; j++) { const a = p[j], b = p[(j + 1) % p.length]; if (rim[j] > 1e-3 || rim[(j + 1) % p.length] > 1e-3) continue; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let edge = false; for (let t = 0; t < whole.length; t++) { const A = whole[t], Z = whole[(t + 1) % whole.length], l = Math.hypot(Z[0] - A[0], Z[1] - A[1]); if (l > 1e-6 && Math.abs((Z[0] - A[0]) * (my - A[1]) - (Z[1] - A[1]) * (mx - A[0])) / l < 1e-3) { edge = true; break; } } if (!edge) continue;
        const A = V[j], E = V[(j + 1) % p.length], A2 = place(a[0], a[1], Math.min(on(f, ...a) - 0.3, deep)), E2 = place(b[0], b[1], Math.min(on(f, ...b) - 0.3, deep)), lit = my > cy && Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]), k0 = c.clone().lerp(MOSS, lit ? 0.75 * green : 0.2 * mossy).multiplyScalar(lit ? 1.02 : 0.62), k1 = e.copy(CR).multiplyScalar(0.5).clone(); tri(A, A2, E2, k0, k1, k1); tri(A, E2, E, k0, k1, k0); } }); }
  for (const q of parts) { if (!q.P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.C, 3)); g.computeVertexNormals(); const o = mesh(g, rockMat(stone)); o.castShadow = shadow; o.receiveShadow = true; o.name = name; W.add(o, q.mid.x, q.mid.z, { solid }); }
  // the turf on top: it runs back, and hangs over the edge
  if (back > 0) { const st = 0.55, G = [0, 0.25, 0.9, back * 0.5, back], T0 = new THREE.Color(S.turf[0]), T1 = new THREE.Color(S.turf[1]); for (const q of parts) { q.P = []; q.C = []; } const row = (u) => { const b = find(u).b, y = hAt(b) + 0.12, hang = 0.12 + 0.5 * smooth((wave(u * 2.1, 3, 0.9, seed) - 0.4) * 2.5) + 0.12 * Math.sin(u * 9.1), o = 0.45 + 0.25 * wave(u, 7, 0.8, 2) + (green ? 0 : -0.3); return [[y - hang, o + 0.10], [y - 0.02, o + 0.12], [y + 0.16, o - 0.3], ...G.slice(2).map((g, i) => [y + 0.2 + 0.16 * (i + 1) * wave(u, g * 5, 0.5, 4), -g])].map(([y, d]) => { const p = find(u), k = side * (hAt(b) * lean - d); return [p.x - Math.cos(p.ry) * k, y + (ground ? ground(p.x, p.z) : 0), p.z + Math.sin(p.ry) * k]; }); };
    let A = null, u0 = 0; const shade = (u, i) => T0.clone().lerp(T1, i === 0 ? 0.05 : 0.3 + 0.6 * wave(u * 2, i * 3, 0.7, 1)).multiplyScalar(i === 0 ? 0.62 : 1); for (let u = 0; u <= total; u += st) { const b = find(u).b, Z = skip(b) ? null : row(u); if (A && Z) { here = part((u + u0) / 2); for (let i = 0; i < A.length - 1; i++) { const a = shade(u0, i), b = shade(u, i), c2 = shade(u, i + 1), d2 = shade(u0, i + 1); tri(A[i], Z[i], Z[i + 1], a, b, c2); tri(A[i], Z[i + 1], A[i + 1], a, c2, d2); } if (r() < 0.75 * green) { const f = r(), i = r() < 0.6 ? 2 : 1; tufts.push([A[i][0] + (Z[i][0] - A[i][0]) * f, A[i][1] - 0.04, A[i][2] + (Z[i][2] - A[i][2]) * f, r() * 6.28, 0.9 + 0.9 * r()]); } } A = Z; u0 = u; }
    const turf = once('cragturf', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); for (const q of parts) { if (!q.P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.C, 3)); g.computeVertexNormals(); const o = mesh(g, turf); o.receiveShadow = true; o.castShadow = false; o.name = name + ' turf'; W.add(o, q.mid.x, q.mid.z, { solid: false }); } }
  if (tufts.length) W.many(makeGrassTuft({ seed: 2, colors: { blade: [S.turf[0], S.turf[1], S.turf[1]] } }), tufts, { shadow: false });
  if (shrubs.length) W.many(makeBush({ seed: 4 }), shrubs.map(q => [q[0], q[1] - 0.1, q[2], q[3], q[4]]), { shadow: false });
  return { total, find, height: hAt };
}
