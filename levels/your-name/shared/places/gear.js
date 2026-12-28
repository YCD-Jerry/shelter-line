// What they carry: the pack he goes up the mountain with, taki({ look: 'hike', pose: 'straps' | 'climb' }); and what they wear on the
// motorbike (pose 'ride', cub.js): helmets, her skirt over the saddle. duo.js puts it on them.
import { loft, limb, V, TAU } from './ink.js';
import { S, mix, loftOf } from './duo.js';

// [its own colour, in the light]
const OLIVE = [0x5e5f4a, 0x9a9874], LOW = [0x5a453e, 0x94705c], STRAP = [0x4c4c3e, 0x7c7a60], DARK = 0x201f1c, TAPE = [0x33332e, 0x5a584c], BUCKLE = [0x9a9684, 0xe4dfcc];

// (on the pack u 0.25 is the side that looks at whoever walks behind him)
// a square canvas pack with a leather bottom: the roomy lower part with a pocket, above the seam a narrower one that rolls over;
// two straps come out of its top, go over the shoulders and back in under the arms. at(x, y, z) is the body it hangs on
export function pack(b, K) {
  const at = (x, y, z) => K.at(V(x, y, z)), B = -0.128, ring = ([y, w, d, e = 3.4]) => { const c = at(0, y, B - d); return { c, x: at(w, y, B - d).sub(c), z: at(0, y, B - 2 * d).sub(c), e }; };
  const T = [[0.953, 0.098, 0.03], [0.96, 0.128, 0.06], [0.984, 0.141, 0.074], [1.039, 0.146, 0.082], [1.116, 0.145, 0.084], [1.187, 0.14, 0.079], [1.217, 0.131, 0.07], [1.226, 0.128, 0.067], [1.237, 0.129, 0.069], [1.281, 0.13, 0.071], [1.33, 0.123, 0.064], [1.364, 0.104, 0.048], [1.38, 0.069, 0.026], [1.383, 0.019, 0.008]], f = loft(T.map(ring)), v = (y) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; return (i + (y - T[i][0]) / (T[i + 1][0] - T[i][0])) / (T.length - 1); };
  b.surf(f, 24, 20, { col: (u, w) => w < v(1.019) ? LOW : OLIVE, sway: (u, w) => 0.0015 * w });
  const all = Array.from({ length: 13 }, (_, i) => i / 12), L = (P, w = 0.0034, o = {}) => b.line(f, P.map(([u, y]) => [u, v(y)]), w, { col: DARK, n: 16, ...o });
  L(all.map(u => [u, 1.017]), 0.0040, { blunt: true, n: 32 }); L(all.map(u => [u, 1.2235]), 0.0105, { blunt: true, n: 32, col: TAPE }); L([[0.155, 1.33], [0.25, 1.345], [0.345, 1.33]]); L([[0.132, 1.19], [0.122, 1.13], [0.136, 1.05]], 0.0030); L([[0.372, 1.19], [0.382, 1.12], [0.368, 1.04]], 0.0030);
  // its pocket: a flat bag sewn on, a flap over it
  { const P = [[1.034, 0.068, 0.004], [1.038, 0.081, 0.013], [1.075, 0.085, 0.018], [1.125, 0.084, 0.016], [1.176, 0.081, 0.009], [1.182, 0.074, 0.003]], q = loft(P.map(([y, w, d]) => { const c = at(0, y, B - 0.156); return { c, x: at(w, y, B - 0.156).sub(c), z: at(0, y, B - 0.156 - d).sub(c), e: 4 }; })); b.surf(q, 18, 6, { col: OLIVE }); b.line(q, [[0.08, 0.72], [0.16, 0.64], [0.25, 0.62], [0.34, 0.64], [0.42, 0.72]], 0.0036, { col: DARK }); }
  // two tapes over the lid with a buckle each, the loop to lift it by
  for (const s of [1, -1]) { const u = 0.25 + s * 0.052; L([[u, 1.372], [u, 1.30], [u + s * 0.002, 1.186]], 0.0125, { blunt: true, col: TAPE, lift: 0.0030, n: 12 }); L([[u, 1.252], [u, 1.238]], 0.0165, { blunt: true, col: BUCKLE, lift: 0.0045, n: 3 }); }
  b.surf(limb([at(0.030, 1.372, B - 0.030), at(0.026, 1.408, B - 0.034), at(-0.026, 1.408, B - 0.034), at(-0.030, 1.372, B - 0.030)], [[0, 0.0070, 0.0035], [1, 0.0070, 0.0035]], V(0, 0, 1), 10), 7, 10, { col: TAPE });
  for (const s of [1, -1]) { const P = [[0.070, 1.352, B - 0.020], [0.092, 1.418, B + 0.026], [0.102, 1.444, -0.045], [0.108, 1.424, 0.040], [0.110, 1.366, 0.112], [0.114, 1.270, 0.146], [0.124, 1.165, 0.150], [0.152, 1.080, 0.118], [0.186, 1.030, 0.040], [0.186, 1.008, -0.060], [0.140, 1.000, B - 0.030]].map(([x, y, z]) => at(s * x, y, z)), mid = at(0, 1.22, 0), C = V(s * 0.35, 0.35, 1).normalize();
    b.surf(strapOf(P, mid, 0.026, 0.0062), 7, 26, { col: STRAP }); }
}
// a flat band along points that lies on a body: its broad side always away from the middle
function strapOf(P, mid, w, t) {
  const R = []; const n = P.length; for (let i = 0; i < n; i++) { const d = V().copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(), o = V().copy(P[i]).sub(mid), z = o.addScaledVector(d, -o.dot(d)).normalize(), x = V().crossVectors(d, z).normalize(), k = mix(0.72, 1, S(0, 0.25, i / n) * S(1, 0.55, i / n)); R.push({ c: P[i], x: x.multiplyScalar(w * k), z: z.multiplyScalar(t), e: 3 }); }
  return loft(R);
}

// a helmet that leaves the face open: over the ears and down to the nape, a small peak, a strap under the chin
export function helmet(b, K, col, { trim = 0x26242a, tape = null } = {}) {
  const M = K.skull, o = V(0, 0.112, -0.016), rx = 0.124, ry = 0.139, rz = 0.141, low = (u) => { const d = Math.abs(((u - 0.25 + 1.5) % 1) - 0.5); return mix(1.16, 2.38, S(0.13, 0.20, d)) - 0.10 * S(0.3, 0.5, d); }, at = (u, t, k = 1) => V(o.x + Math.cos(u * TAU) * Math.sin(t) * rx * k, o.y + Math.cos(t) * ry * k, o.z + Math.sin(u * TAU) * Math.sin(t) * rz * k).applyMatrix4(M), f = (u, v) => at(u, Math.max(0.02, v * low(((u % 1) + 1) % 1)));
  b.surf(f, 30, 13, { col }); const rim = (v0, k) => (u, v) => { const a = v * TAU, t = low(((u % 1) + 1) % 1), p = at(u, t - 0.02, 1), q = at(u, t - 0.02, 0.93), y = at(u, t + 0.04, 0.97).sub(at(u, t - 0.08, 0.97)).multiplyScalar(0.36), c = p.clone().lerp(q, 0.35); return c.addScaledVector(p.sub(q), Math.cos(a) * 0.62).addScaledVector(y, Math.sin(a)); }; b.surf(rim(), 30, 6, { col: [trim, 0x58545c] });
  if (tape) for (const s of [-1, 1]) b.line(f, Array.from({ length: 9 }, (_, i) => [0.25 + s * (0.02 + i / 8 * 0.46), 0.60 + 0.05 * Math.sin(i)]), 0.010, { col: tape, blunt: true, n: 20 });
  // the peak
  b.surf((u, v) => { const a = mix(0.25 - 0.115, 0.25 + 0.115, u), p = at(a, 1.10), q = at(a, 1.10, 1.0).add(V(0, -0.004, 0.034 * Math.sin(Math.PI * u) ** 0.6).transformDirection(M).multiplyScalar(0.036 * Math.sin(Math.PI * u) ** 0.6)); return p.lerp(q, v); }, 12, 3, { col: [trim, 0x58545c], wrap: false });
  for (const s of [-1, 1]) b.surf(limb([V(s * 0.108, 0.040, 0.004), V(s * 0.074, -0.004, 0.022), V(0, -0.020, 0.036)].map(p => p.applyMatrix4(M)), [[0, 0.0070, 0.0022], [1, 0.0070, 0.0022]], V(0, 0, 1), 7), 5, 7, { col: [trim, 0x58545c] });
}
// her skirt when she sits astride: round the hips, then over each thigh nearly to the knee
export function astride(b, K, col) {
  const D = K.D, mid = K.legL.hip.clone().add(K.legR.hip).multiplyScalar(0.5), y = D.waist, DARK = [0x15161f, 0x3c4158];
  const f = loftOf(K, [[y + 0.006, 0.106, 0.084], [y - 0.05, 0.128, 0.106], [y - 0.12, 0.158, 0.134, -0.006], [y - 0.18, 0.172, 0.146, -0.008], [y - 0.215, 0.150, 0.128, -0.006], [y - 0.225, 0.06, 0.06, 0]], { e: 2.5 }); b.surf(f, 34, 10, { col }); for (let i = 0; i < 18; i++) b.line(f, [[(i + 0.5) / 18, 0.14], [(i + 0.5) / 18, 0.45], [(i + 0.5) / 18, 0.76]], 0.0024, { col: DARK, n: 6 });
  for (const l of [K.legL, K.legR]) { const w = limb([l.hip.clone().addScaledVector(l.t, -0.03), l.hip.clone().addScaledVector(l.t, 0.12), l.hip.clone().addScaledVector(l.t, 0.215), l.hip.clone().addScaledVector(l.t, 0.300)], [[0, 0.080, 0.086], [0.4, 0.092, 0.094], [1, 0.098, 0.094]], l.front, 8); b.surf(w, 26, 8, { col, sway: (u, v) => 0.006 * v * v }); for (let i = 0; i < 12; i++) b.line(w, [[(i + 0.5) / 12, 0.05], [(i + 0.45) / 12, 0.5], [(i + 0.5) / 12, 0.99]], 0.0022, { col: DARK, n: 6 }); }
}
