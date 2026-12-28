// The lesson, second by second (one beat is one second). Only numbers, no Three.js.
//    0  the last row, late in the afternoon: she sits by the window, the teacher writes      8  slowly up to her
//   13  beside her: hills in the window, the curtain moves                                 18  down to her notebook
//   20  the wind turns a page; the next one is not in her hand: who are you?              27  and that page goes over the whole picture
// In here everything is told in the room's own metres: from the middle of the floor, x to the windows, z to the blackboard, y up.
import { posAt, P } from 'engine/path.js';
const { min, max } = Math, clamp = (t) => min(1, max(0, t)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;

export const K = 1.8;                                                        // people, and all they use, are this much bigger than life (places/size.js)
export const T = { turn: 5.6, up: 8, near: 13.4, down: 17.4, page: 20.2, words: 21.0, over: 27.0, white: 28.7, end: 30 };
const AISLE = 2.39, corner = P[1];                                           // the line goes up the aisle by the windows
export const ROOM = { x: corner.x - AISLE * K, z: 4.22 * K };                // where the middle of the floor stands in the world
export const at = (x, y, z) => [ROOM.x + x * K, y * K, ROOM.z + z * K];
export const desk = (c, r) => [2.95 - 1.12 * c, 2.35 - 1.38 * r];            // the middle of a desk; the chair stands 0.52 behind it
export const HER = [0, 3], BOOK = [desk(...HER)[0] - 0.02, 0.705, desk(...HER)[1] - 0.01];        // (the notebook's spine)

// [second it is reached, how long the way takes, eye, what it looks at, width of view; the same for an upright phone]
const B = BOOK, VIEW = [
  [0, 0, [-2.3, 1.78, -5.0], [1.65, 0.92, 0.3], 46, [1.0, 2.02, -5.4], [2.70, 0.86, 0.1], 71],
  [8, 8, [-1.95, 1.72, -4.75], [1.75, 0.94, 0.3], 45, [1.05, 1.95, -5.1], [2.74, 0.86, 0.1], 69],
  [13.4, 5.4, [1.42, 1.26, -1.96], [3.1, 1.06, -2.10], 36, [1.36, 1.30, -2.16], [3.1, 1.06, -2.08], 54],
  [17.2, 3.8, [1.48, 1.25, -1.93], [3.1, 1.05, -2.10], 35, [1.42, 1.29, -2.13], [3.1, 1.05, -2.08], 53],
  [20.0, 2.8, [B[0] - 0.06, 1.40, B[2] - 0.27], [B[0] - 0.045, 0.70, B[2] + 0.02], 27, [B[0] - 0.04, 1.44, B[2] - 0.30], [B[0] - 0.075, 0.70, B[2] + 0.02], 36],
  [27, 7, [B[0] - 0.075, 1.31, B[2] - 0.20], [B[0] - 0.075, 0.70, B[2] + 0.02], 24, [B[0] - 0.06, 1.35, B[2] - 0.22], [B[0] - 0.09, 0.70, B[2] + 0.02], 32],
];
const pick = (V, tall) => tall ? [V[5], V[6], V[7]] : [V[2], V[3], V[4]], drift = (t) => t;
export function pose(b, tall, o) {
  let i = 0; while (i < VIEW.length - 1 && b >= VIEW[i + 1][0]) i++; const A = pick(VIEW[i], tall), N = VIEW[i + 1]; let p = A[0], t = A[1], f = A[2];
  if (N) { const C = pick(N, tall), long = N[1] > 6 || N[0] === 17.2, q = (b - (N[0] - N[1])) / N[1], k = long ? drift(clamp(q)) : quint(q); p = p.map((v, j) => lerp(v, C[0][j], k)); t = t.map((v, j) => lerp(v, C[1][j], k)); f = lerp(f, C[2], k); }
  o.p = at(...p); o.t = at(...t); o.fov = f; return o;
}
