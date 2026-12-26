// After the light has gone, second by second (one beat is one second). Only numbers, no Three.js.
//    0  morning on the edge of the crater: he lies there      3  he sits up      6.6  his right hand comes up, closed
//    8.6  he opens it (the player does): there is nothing in it        13  up into the sun
//   14  years later, the footbridge at evening: he and an older colleague walk along it       18  she stops and turns round
//   20.6  a small goodbye, the ring on her hand      24  she goes      32  he stands there alone; he looks into his hand      39  white
// NOT SEEN in the film (the director's table): how they stand is our own guess, and is only blocked out.
import { posAt } from 'engine/path.js';
const { min, max, sqrt } = Math, clamp = (t) => min(1, max(0, t)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;
export const K = 1.8;                                                        // people are this much bigger than life (places/size.js)
export const T = { up: 2.8, hand: 6.4, open: 8.6, sky: 11.8, city: 14, stop: 18, turn: 18.3, bye: 20.4, ring: 21.5, down: 23.4, go: 24.3, look: 33.0, end: 39 };
const S2 = sqrt(0.5);
// the edge: his own metres, x to his left, y up, z ahead of him, from where he sits
export const HE = (() => { const p = posAt(0); return { x: p.x + 1.6 * S2 + 1.5 * S2, z: p.z + 1.6 * S2 - 1.5 * S2, ry: Math.PI / 4 }; })();
const edge = ([x, y, z]) => [HE.x + K * (x * S2 + z * S2), y * K, HE.z + K * (-x * S2 + z * S2)];
// the bridge: metres along it, across it (away from us), up. The way over it is one straight line from where the line comes on to it
const a = posAt(T.city), e = posAt(20.2), len = Math.hypot(e.x - a.x, e.z - a.z), dx = (e.x - a.x) / len, dz = (e.z - a.z) / len;
export const on = (u, s) => ({ x: a.x + dx * u - dz * s, z: a.z + dz * u + dx * s }), RY = Math.atan2(dx, dz), U = 9.6;           // U: where they stop
const deck = ([u, s, y]) => { const q = on(U + u, s); return [q.x, y, q.z]; };

// [second it is reached, how long the way takes, whose metres, eye, what it looks at, width of view; the same for an upright phone]
const VIEW = [
  [0, 0, edge, [1.25, 1.12, -3.2], [-0.62, 0.74, 0.9], 43, [0.80, 1.25, -3.8], [-0.55, 0.74, 0.8], 56],
  [4.6, 4.6, edge, [1.18, 1.10, -3.1], [-0.62, 0.75, 0.9], 43, [0.76, 1.23, -3.7], [-0.55, 0.75, 0.8], 56],
  [8.2, 3.6, edge, [0.22, 0.88, 0.26], [-0.07, 0.43, 0.60], 21, [0.21, 0.90, 0.25], [-0.05, 0.44, 0.59], 36],
  [11.8, 3.6, edge, [0.20, 0.87, 0.28], [-0.07, 0.43, 0.60], 20, [0.19, 0.89, 0.27], [-0.05, 0.44, 0.59], 35],
  [14.0, 2.2, edge, [0.18, 0.98, 0.34], [0.3, 2.0, 2.1], 40, [0.18, 0.98, 0.34], [0.3, 2.0, 2.1], 54],
];
const CITY = [
  [14, 0, deck, [-7.5, -6.6, 2.2], [-0.5, 1.6, 6.4], 38, [-7.0, -7.2, 2.2], [-1.0, 1.4, 6.4], 58],
  [16.8, 2.8, deck, [-7.5, -6.6, 2.2], [-0.2, 1.55, 2.4], 36, [-7.6, -7.6, 2.3], [-0.9, 1.6, 2.4], 56],
  [21.0, 3.2, deck, [-4.9, -1.9, 2.75], [0.55, 2.35, 1.95], 30, [-5.6, -2.3, 2.75], [0.95, 2.1, 1.95], 48],
  [24.2, 3.2, deck, [-4.8, -1.9, 2.75], [0.55, 2.35, 1.95], 30, [-5.5, -2.3, 2.75], [0.95, 2.1, 1.95], 48],
  [33.5, 9.3, deck, [-1.7, -8.0, 3.2], [0.45, 1.95, 2.2], 41, [-1.2, -8.2, 3.0], [0.25, 2.5, 2.2], 54],
  [39, 5.5, deck, [-1.5, -7.5, 3.1], [0.40, 1.95, 2.2], 40, [-0.9, -7.0, 2.9], [0.20, 2.5, 2.2], 52],
];
export function pose(b, tall, o) {
  const V = b < T.city ? VIEW : CITY, pick = (r) => tall ? [r[6], r[7], r[8]] : [r[3], r[4], r[5]]; let i = 0; while (i < V.length - 1 && b >= V[i + 1][0]) i++;
  const R = V[i], A = pick(R), N = V[i + 1]; let p = A[0], t = A[1], f = A[2];
  if (N) { const C = pick(N), q = quint((b - (N[0] - N[1])) / N[1]); p = p.map((v, j) => lerp(v, C[0][j], q)); t = t.map((v, j) => lerp(v, C[1][j], q)); f = lerp(f, C[2], q); }
  o.p = R[2](p); o.t = R[2](t); o.fov = f; return o;
}
