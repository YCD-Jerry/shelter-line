// 小满: a person of our own, made to try face.js with and to copy the way of doing it from. Nobody out of a film, no real person.
// She is grown up and keeps the weather station on a hill: a chestnut bob, parted on her left and tucked behind that ear with a leaf
// of green enamel, freckles, hazel-green eyes, a moss-green work jacket with a cream collar.
//
//   const s = xiaoman(); scene.add(s.group); each frame: s.see(camera, sunDirection)
// All measures in heads: chin y = 0, crown y = 1, the ears at z = 0, + x is her left, she looks along +z.
import * as THREE from 'three';
import { rng } from 'models/core.js';
import { Ink, V, TAU, loft, limb } from './ink.js';
import { face, skin, table, smooth } from './face.js';

const { PI, sin, cos, abs, max, min, exp } = Math, RAD = PI / 180;
const HAIR = [0x8c4a36, 0xc06a44], HAIRLINE = 0x3a1a14, SKIN_ = [0xe59a7c, 0xffd6ba], JACKET = [0x4a6650, 0x6b8a63], COLLAR = [0xc9b496, 0xf7ecd6], LEAF = [0x1f7a5c, 0x59c79a];

// the eye, read at seven places from its inner corner to its outer one: upper lid, lower lid, how thick the lash is
const FRONT = { eye: [0.172, 0.432, 0.0765, 0.0800], up: [-0.42, 0.22, 0.70, 0.93, 0.95, 0.66, 0.05], lo: [-0.46, -0.66, -0.84, -0.93, -0.90, -0.66, -0.06], th: [0.06, 0.15, 0.24, 0.29, 0.33, 0.38, 0.30], iris: [0.166, 0.430, 0.0560, 0.0735], brow: [0.082, 0.566, 0.268, 0.590], brow2: [0.0095, 0.0042, 0.018, 0.10] };
const NEAR = { ...FRONT, eye: [0.180, 0.432, 0.0755, 0.0800], iris: [0.166, 0.430, 0.0535, 0.0735], brow: [0.092, 0.566, 0.276, 0.588] };
const FAR = { eye: [0.143, 0.432, 0.0610, 0.0790], up: [-0.36, 0.28, 0.76, 0.96, 0.90, 0.54, -0.04], lo: [-0.42, -0.64, -0.84, -0.92, -0.84, -0.56, -0.12], th: [0.08, 0.17, 0.26, 0.31, 0.34, 0.36, 0.26], iris: [0.148, 0.430, 0.0480, 0.0735], brow: [0.066, 0.568, 0.232, 0.582], brow2: [0.0090, 0.0050, 0.016, 0.08] };
// from the side the eye is a wedge: high in front, closing toward the ear
const SIDE = { eye: [0.238, 0.432, 0.0560, 0.0800], up: [0.62, 0.90, 0.96, 0.86, 0.66, 0.36, -0.04], lo: [-0.70, -0.92, -0.92, -0.80, -0.62, -0.40, -0.14], th: [0.22, 0.32, 0.34, 0.33, 0.32, 0.32, 0.26], iris: [0.212, 0.430, 0.0330, 0.0735], brow: [0.150, 0.572, 0.318, 0.578], brow2: [0.0095, 0.0042, 0.016, -0.06] };

const DESIGN = {
  id: 'xiaoman', eye: { y: 0.432 }, socket: 0.012,
  //      height, half width, front, back, roundness
  skull: [[0.000, 0.020, 0.262, 0.226, 2.0], [0.014, 0.066, 0.296, 0.150, 2.0], [0.045, 0.122, 0.316, 0.050, 2.0], [0.095, 0.180, 0.322, -0.060, 2.05], [0.160, 0.234, 0.328, -0.160, 2.15], [0.230, 0.277, 0.334, -0.260, 2.25], [0.300, 0.306, 0.341, -0.345, 2.3], [0.380, 0.326, 0.346, -0.415, 2.3], [0.460, 0.337, 0.348, -0.460, 2.3], [0.560, 0.345, 0.354, -0.488, 2.25], [0.660, 0.343, 0.350, -0.486, 2.2], [0.760, 0.320, 0.320, -0.452, 2.1], [0.850, 0.268, 0.254, -0.372, 2.05], [0.920, 0.198, 0.164, -0.268, 2.0], [0.970, 0.118, 0.066, -0.168, 2.0], [1.000, 0.004, -0.045, -0.055, 2.0]],
  // how far the middle of the face comes forward, and how broad that is. The same nose is drawn long from the side and hardly at all from the front
  nose: {
    front: [[0.00, 0, 0.07], [0.055, 0.004, 0.070], [0.105, -0.008, 0.085], [0.142, 0.004, 0.075], [0.166, -0.002, 0.075], [0.190, 0.005, 0.070], [0.222, 0.004, 0.040], [0.243, 0.018, 0.034], [0.262, 0.036, 0.032], [0.300, 0.029, 0.029], [0.360, 0.015, 0.028], [0.430, 0.003, 0.034], [0.500, -0.004, 0.060], [0.60, 0, 0.10], [1.0, 0, 0.1]],
    quarter: [[0.00, 0, 0.07], [0.055, 0.007, 0.070], [0.105, -0.012, 0.085], [0.142, 0.007, 0.070], [0.166, -0.003, 0.070], [0.190, 0.009, 0.062], [0.222, 0.005, 0.038], [0.243, 0.026, 0.034], [0.264, 0.054, 0.030], [0.300, 0.043, 0.027], [0.360, 0.022, 0.027], [0.430, 0.002, 0.034], [0.500, -0.010, 0.070], [0.60, 0, 0.12], [1.0, 0, 0.1]],
    side: [[0.00, 0.000, 0.08], [0.050, 0.012, 0.080], [0.103, -0.012, 0.095], [0.138, 0.011, 0.075], [0.163, -0.003, 0.075], [0.187, 0.016, 0.062], [0.218, 0.006, 0.046], [0.241, 0.030, 0.040], [0.270, 0.074, 0.034], [0.300, 0.061, 0.031], [0.352, 0.034, 0.030], [0.410, 0.010, 0.036], [0.462, -0.011, 0.060], [0.520, -0.008, 0.120], [0.60, 0.004, 0.15], [1.0, 0, 0.1]],
  },
  // the edge of the far cheek from three quarters: brow, hollow of the eye, cheek, a slight hollow beside the mouth
  far: [[0.00, 0], [0.080, 0.002], [0.170, -0.012], [0.250, 0.002], [0.325, 0.020], [0.395, 0.004], [0.455, -0.024], [0.520, -0.008], [0.590, 0.010], [0.70, 0], [1.0, 0]],
  heights: [0, 0.006, 0.016, 0.030, 0.048, 0.070, 0.094, 0.114, 0.130, 0.143, 0.154, 0.163, 0.172, 0.182, 0.194, 0.207, 0.219, 0.229, 0.238, 0.247, 0.256, 0.265, 0.275, 0.288, 0.305, 0.327, 0.352, 0.380, 0.410, 0.440, 0.470, 0.505, 0.545, 0.590, 0.640, 0.700, 0.765, 0.830, 0.890, 0.940, 0.975, 0.992, 1.0],
  draw: { front: FRONT, near: NEAR, far: FAR, side: SIDE },
  // x0 .. x1: from where to where (+ the near side), the height, how heavy; corner: where the line grows heavier once more; nose: where its shade lies, how large
  mouth: {
    front: { x0: -0.058, x1: 0.058, y: 0.163, w: 0.0036, smile: 0.0070, dip: 0.0024, corner: 0.98, lip: 1, nose: [0.000, 0.2300, 0.0170, 0.0085] },
    quarter: { x0: -0.040, x1: 0.076, y: 0.163, w: 0.0036, smile: 0.0070, dip: 0.0020, corner: 0.98, lip: 1, nose: [0.010, 0.2305, 0.0175, 0.0085] },
    side: { x0: -0.010, x1: 0.142, y: 0.163, w: 0.0036, smile: 0.0060, dip: 0.0000, corner: 0.96, lip: 0.6, nose: [0.034, 0.2360, 0.0150, 0.0080] },
  },
  spots: [[0.110, 0.312, 0.0052, 0.55], [0.142, 0.330, 0.0044, 0.5], [0.168, 0.303, 0.0050, 0.55], [0.200, 0.322, 0.0042, 0.45], [0.138, 0.290, 0.0038, 0.45], [-0.106, 0.318, 0.0046, 0.5], [-0.134, 0.298, 0.0052, 0.55], [-0.166, 0.322, 0.0042, 0.5], [-0.192, 0.300, 0.0048, 0.5], [0.028, 0.318, 0.0040, 0.45], [-0.030, 0.334, 0.0036, 0.4], [-0.214, 0.330, 0.0036, 0.4]],
  colour: { own: SKIN_[0], lit: SKIN_[1], line: 0x5a2a26, lash: 0x2c1512, brow: 0x7a3d2a, mouth: 0x96443c, blush: 0xf59a86, spot: 0xd98f6c, iris: [0x17271f, 0x3e6b48, 0x9cb865, 0xe8e29a] },
};

// ---------------------------------------------------------------- hair
// the skull met by a line from its middle: az round it, tilt down from the crown; off: how far above it the hair lies
const at = skin(DESIGN), MID = V(0, 0.52, -0.06), SK = table(DESIGN.skull);
const on = (az, tilt, off) => { const d = V(sin(tilt) * sin(az), cos(tilt), sin(tilt) * cos(az)), inside = (r) => { const p = d.clone().multiplyScalar(r).add(MID); if (p.y >= 0.999 || p.y < 0) return false; const [W, F, B, e] = SK(p.y); return Math.pow(abs(p.x) / W, e) + Math.pow(abs(p.z - (F + B) / 2) / ((F - B) / 2), e) < 1; }; let lo = 0.05, hi = 0.9; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (inside(m)) lo = m; else hi = m; } return d.multiplyScalar(lo + off).add(MID); };
const PART = (t) => on((0.34 - 0.14 * t) * (1 - t) + t * 2.6 * smooth(0.55, 0.9, t), 0.86 - 1.55 * t < 0 ? 1.55 * t - 0.86 : 0.86 - 1.55 * t, 0.040);       // t: 0 at the forehead, 0.55 over the crown, 1 behind it
// a lock from the parting: over the dome of the head to its widest place, then straight down to y1, its end turned in
function strand(az, y1, { lift = 0.060, curl = 0.050, wave = 0, t = 0.12 + 0.62 * smooth(0.5, 2.6, abs(az)) } = {}) {
  const P = [PART(t).lerp(MID, 0.03)], from = Math.atan2(P[0].x, P[0].z - MID.z), root = Math.acos(min(1, (P[0].y - MID.y) / P[0].distanceTo(MID))), way = (() => { let d = az - from; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; })(); for (let i = 1; i <= 5; i++) { const k = i / 5, a = from + way * smooth(-0.15, 0.62, k), tilt = root + (1.50 - root) * k; P.push(on(a, tilt, 0.042 + (lift - 0.020) * sin(min(1, k * 1.25) * PI / 2) + 0.012 * sin(k * PI))); }
  const w = P[5].clone(), out = V(sin(az), 0, cos(az)); for (let i = 1; i <= 5; i++) { const k = i / 5; P.push(w.clone().setY(w.y + (y1 - w.y) * k).addScaledVector(out, 0.016 * sin(k * PI * 0.9) + wave * sin(k * 6.5 + az * 3) * 0.012 - curl * k * k * k)); }
  return P;
}
// the fringe: from the parting across the forehead to her right; the last ones run into the hair at the temple
const FRINGE = [
  { P: [[0.082, 0.988, 0.185], [0.066, 0.930, 0.322], [0.028, 0.800, 0.392], [-0.030, 0.680, 0.412], [-0.078, 0.590, 0.404]], w: 0.120 },
  { P: [[0.080, 0.998, 0.170], [0.030, 0.940, 0.318], [-0.040, 0.805, 0.386], [-0.112, 0.680, 0.392], [-0.168, 0.570, 0.366]], w: 0.135 },
  { P: [[0.076, 1.006, 0.150], [-0.010, 0.950, 0.296], [-0.110, 0.810, 0.356], [-0.196, 0.670, 0.342], [-0.250, 0.530, 0.300]], w: 0.140 },
  { P: [[0.072, 1.012, 0.125], [-0.050, 0.960, 0.262], [-0.180, 0.810, 0.300], [-0.270, 0.650, 0.262], [-0.318, 0.460, 0.216], [-0.312, 0.300, 0.196]], w: 0.140 },
  { P: [[0.086, 0.992, 0.181], [0.104, 0.930, 0.312], [0.146, 0.810, 0.358], [0.206, 0.700, 0.330], [0.266, 0.610, 0.256]], w: 0.110 },
  { P: [[0.090, 1.000, 0.155], [0.150, 0.940, 0.268], [0.226, 0.800, 0.284], [0.296, 0.670, 0.220], [0.350, 0.560, 0.110], [0.376, 0.480, -0.010]], w: 0.130 },
];
// their shapes laid flat on the forehead: where the fringe takes the light away (read in face.js: across = turn round the head, up = height)
function fringe() {
  const n = 256, D = new Uint8Array(n * n), put = (x, y) => { const i = Math.round(x), j = Math.round(y); if (i >= 0 && j >= 0 && i < n && j < n) D[j * n + i] = 255; };
  for (const { P, w } of FRINGE) { const C = new THREE.CatmullRomCurve3(P.map(p => V(...p))); for (let i = 0; i <= 200; i++) { const t = i / 200, p = C.getPoint(t), k = (t < 0.35 ? 0.6 + 0.4 * sin(t / 0.35 * PI / 2) : Math.pow(max(0, 1 - ((t - 0.35) / 0.65) ** 1.7), 0.9)) * w * 0.5; for (let s = -1; s <= 1; s += 0.05) { const q = V(p.x + k * s * 0.86, p.y + k * s * 0.5, p.z), a = Math.atan2(q.x, q.z) / (PI / 2); put((a * 0.5 + 0.5) * n, q.y * n); put((a * 0.5 + 0.5) * n, q.y * n + 1); } } }
  // smooth its edge: a border one or two dots wide becomes a soft slope that the shader cuts sharp
  let A = Float32Array.from(D, v => v / 255); for (let k = 0; k < 3; k++) { const B = new Float32Array(n * n); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += A[(j + a) * n + i + b]; B[j * n + i] = s / 9; } A = B; }
  const t = new THREE.DataTexture(Uint8Array.from(A, v => v * 255), n, n, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
DESIGN.fringe = fringe;

// one broad shine across the hair, broken from lock to lock; thin darker strands along each of them
const HAIR_X = { decl: 'varying vec3 vT;', head: 'attribute vec3 aTex; varying vec3 vT;', begin: ' vT = aTex;', colour: `if (vT.z > 0.0) { float e_ = abs(vT.x - 0.5) * 2.0, w2_ = fwidth(vT.y) + 0.002, a_ = vT.z * 0.045 + 0.030 * e_ * e_ + 0.012 * sin(vT.x * 24.0 + vT.z * 9.0);
   float b_ = smoothstep(0.245 + a_ - w2_, 0.245 + a_ + w2_, vT.y) * (1.0 - smoothstep(0.330 - a_ * 0.6 - w2_, 0.330 - a_ * 0.6 + w2_, vT.y)); lit_ = mix(lit_, vec3(1.0, 0.66, 0.40), b_ * 0.70); own_ = mix(own_, lit_, b_ * 0.22);
   float x_ = vT.x * 5.0 + vT.z * 3.7, f_ = abs(fract(x_) - 0.5), s_ = (1.0 - smoothstep(0.035, 0.035 + fwidth(x_), 0.5 - f_)) * smoothstep(0.42, 0.75, vT.y) * step(fwidth(x_), 0.35); lit_ = mix(lit_, own_, s_ * 0.55); own_ *= 1.0 - s_ * 0.22; }` };

function hair() {
  const b = new Ink(), r = rng(24); b.X = []; const mid = V(0, 0.50, -0.06), opt = (id) => ({ col: HAIR, edge: HAIRLINE, mid, soft: 0.80, tex: (u, v) => [u < 0.5 ? u * 2 : 2 - u * 2, v, id] });
  const lay = (P, w, thick, id, o = {}) => { const C = new THREE.CatmullRomCurve3(P), n = 20, R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = C.getPoint(t), d = C.getTangent(t), out = p.clone().sub(mid).setY((p.y - 0.5) * 0.7).normalize(), x = V().crossVectors(d, out).normalize(), z = V().crossVectors(x, d).normalize(); if (z.dot(out) < 0) z.negate(); const fat = o.fat ?? 0.45, k = (t < fat ? (o.start ?? 0.62) + (1 - (o.start ?? 0.62)) * sin(t / fat * PI / 2) : Math.pow(max(0, 1 - ((t - fat) / (1 - fat)) ** (o.point ?? 2.6)), 0.8)) * 0.985 + 0.015; R.push({ c: p, x: x.multiplyScalar(w / 2 * k), z: z.multiplyScalar(thick / 2 * Math.pow(k, 0.6)), e: 1.9 }); } b.surf(loft(R), 12, 24, { ...opt(id), line: o.line ?? true }); };
  // what lies under the locks, so that nothing shows between them. Its edge is the hairline: high over the forehead, down in front of the ears, low at the back
  const edge = (f) => 0.80 - 0.12 * smooth(0.40, 0.85, f) - 0.17 * smooth(0.82, 1.18, f) - 0.15 * exp(-(((f - 1.37) / 0.075) ** 2)) - 0.42 * smooth(1.46, 1.80, f), tiltOf = (a, y) => { let lo = 0, hi = 2.6; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (on(a, m, 0).y > y) lo = m; else hi = m; } return lo; }, ED = Array.from({ length: 129 }, (_, i) => { const a = i / 128 * TAU - PI; return tiltOf(a, edge(abs(a))); });
  b.surf((u, v) => { const a = u * TAU - PI, k = min(127.999, max(0, u * 128)), i = Math.floor(k), t = ED[i] + (ED[i + 1] - ED[i]) * (k - i); return on(a, max(0.02, t * (1 - v)), 0.012 + 0.022 * min(1, v * 3) + 0.030 * smooth(0.40, 0.85, v)); }, 128, 12, { ...opt(0), line: false });
  // two layers from the parting down to the jaw. On her left the hair is tucked behind the ear
  for (const [n, lift, low, w, line] of [[15, 0.050, 0.030, 0.185, false], [21, 0.080, 0.085, 0.150, true]]) for (let i = 0; i < n; i++) { const k = i / (n - 1), a0 = -58 * RAD - k * (360 - 58 - 104) * RAD, a = a0 < -PI ? a0 + TAU : a0, back = smooth(2.0, 2.8, abs(a)), wide = w * (i % 3 === 1 ? 0.72 : 1.08) * (0.9 + r() * 0.25); lay(strand(a, low + (r() - 0.5) * 0.075 - back * 0.035, { lift: lift + (i % 2) * 0.010, curl: 0.050 + r() * 0.040, wave: r() * 0.9 }), wide, 0.050, 0.2 + r() * 0.8, { line, point: 2.4 + r() * 2.2, fat: 0.60, start: 0.22 }); }
  FRINGE.forEach((f, i) => lay(f.P.map(p => V(...p)), f.w, 0.042, 0.25 + i * 0.13, { start: 0.55, fat: 0.40, point: 1.9 }));
  return b;
}

function rest() {
  const b = new Ink(), P = V;
  for (const e of [1, -1]) {       // ears
    const f = (u, v) => { const a = u * TAU, r = sin(v * PI / 2), out = cos(v * PI / 2), y = sin(a) * r, z = cos(a) * r, low = 1 - 0.32 * smooth(0, -1, y); return P(e * (0.322 + 0.020 + 0.034 * out + 0.030 * r * (0.5 - 0.5 * z)), 0.385 + 0.108 * y, -0.055 + 0.062 * z * low + 0.018 * y); };
    b.surf(f, 20, 8, { col: SKIN_, edge: DESIGN.colour.line, out: P(e, 0, 0), v0: 0.05 }); b.line(f, [[0.06, 0.62], [0.20, 0.60], [0.34, 0.60], [0.48, 0.58], [0.60, 0.42]], 0.0075, { col: [0xa8604e, 0xc98672], lift: 0.004 });
  }
  b.surf(limb([P(0, -0.50, -0.105), P(0, -0.24, -0.085), P(0, 0.02, -0.055), P(0, 0.20, -0.040)], [[0, 0.200, 0.190], [0.45, 0.126, 0.132], [1, 0.128, 0.150]], P(0, 0, 1), 12), 30, 14, { col: SKIN_, edge: DESIGN.colour.line });
  // shoulders, jacket, its collar standing open
  const ring = (y, w, f, k, z = -0.09) => ({ c: P(0, y, z), x: P(w, 0, 0), z: P(0, 0, (f + k) / 2), e: 2.5 });
  b.surf(loft([ring(-1.45, 0.76, 0.46, 0.46), ring(-1.05, 0.83, 0.47, 0.47), ring(-0.76, 0.84, 0.41, 0.41), ring(-0.58, 0.74, 0.33, 0.33), ring(-0.46, 0.55, 0.28, 0.28), ring(-0.37, 0.37, 0.24, 0.24), ring(-0.31, 0.25, 0.20, 0.20)]), 72, 36, { col: JACKET });
  // the collar stands up behind and falls open in front, its inside turned out over the jacket
  const stand = (u, v, k = 0) => { const a = (u - 0.5) * (TAU - 0.50), f = Math.pow(abs(u - 0.5) * 2, 4), up = 0.17 * v * (1 - 0.35 * f), out = 0.185 + 0.055 * v + 0.085 * f * v + k; return P(sin(a + PI) * out * 1.12, -0.335 + up - 0.050 * f, -0.095 - cos(a) * out + 0.055 * f * v); };
  b.surf((u, v) => stand(u, v < 0.5 ? v * 2 : 2 - v * 2, v < 0.5 ? 0 : 0.020), 48, 10, { col: COLLAR, wrap: false, out: P(0, 0.2, 0), edge: 0x6b5237 });
  // the leaf that holds the hair
  const L = P(0.382, 0.545, 0.085), X = P(-0.30, -0.20, -0.93).normalize(), Y = P(0.10, 0.96, -0.24).normalize(), Z = V().crossVectors(X, Y).normalize(); if (Z.x < 0) Z.negate();
  const leaf = (u, v) => { const t = v, w = 0.034 * sin(PI * Math.pow(t, 0.8)) + 0.001, a = u * TAU; return L.clone().addScaledVector(X, (t - 0.5) * 0.150).addScaledVector(Y, cos(a) * w).addScaledVector(Z, 0.012 + sin(a) * 0.009); }; b.surf(leaf, 10, 10, { col: LEAF, edge: 0x0d3a2c }); b.line(leaf, [[0.25, 0.08], [0.25, 0.5], [0.25, 0.92]], 0.006, { col: [0x9fe3c4, 0xd9fbe9], lift: 0.002 });
  return b;
}

export function xiaoman(o = {}) {
  const h = face(DESIGN, o); h.mine(hair().geometry(), 'xiaoman hair', 'hair', HAIR_X); h.mine(rest().geometry(), 'xiaoman'); return h;
}
