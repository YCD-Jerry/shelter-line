// The skeleton of the passers-by (folk.js): their measures, how each way of moving looks on a body of that size, and what hair,
// hems and sleeves do behind it. All of it is worked out while the level loads and written into a texture: one row for every
// moment of a movement, three dots for every joint. The card reads a person's own row, so a hundred people can walk, wait and
// look at their phones, each for himself, in one draw.
//
//   const R = rig('F');            F woman, M man, K child of about seven
//   R.move('walk')  ->  { row, n, secs, far }         where it lies in R.tex; far: metres one round carries (0: he stays where he is)
//                                   back: right behind them lie as many rows for his way back (two who hold hands: folk.js)
//   R.at('walk', 3)                 the joints of its third moment as numbers, for whoever wants the shape itself
//   MOVES                           the ways of moving there are. One with `way: [a, b]` is done once, from a's first moment to b's first, while he
//                                   turns `round` degrees to the left; move() then has { round, then: 'b' } besides (acts() in folk.js plays them)
//
// The movements themselves are recorded (folkmoves.js); here they are fitted: the feet are put where they touch the ground, women
// walk on a narrower track than the actor did, heads are held up, arms reach for a phone or a bag.
import * as THREE from 'three';
import { once } from 'models/core.js';
import { clip, BONES, PARENT } from './folkmoves.js';

const PI = Math.PI, D = PI / 180, { sin, cos, sqrt, abs, max, min, hypot, atan2 } = Math;
// ---------------------------------------------------------------- turns as [x, y, z, w], places as [x, y, z]
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qi = (a) => [-a[0], -a[1], -a[2], a[3]], qn = (a) => { const l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2] + a[3] * a[3]) || 1; return [a[0] / l, a[1] / l, a[2] / l, a[3] / l]; };
const rot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const turn = (axis, a) => { const s = sin(a / 2); return [axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0, cos(a / 2)]; };
const mixq = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k; return qn([a[0] * (1 - k) + b[0] * s, a[1] * (1 - k) + b[1] * s, a[2] * (1 - k) + b[2] * s, a[3] * (1 - k) + b[3] * s]); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const between = (u, v) => { const c = cross(u, v), w = 1 + dot(u, v); return w < 1e-5 ? (abs(u[0]) < 0.9 ? qn([0, -u[2], u[1], 0]) : qn([u[2], 0, -u[0], 0])) : qn([...c, w]); };
const basis = (x, y, z) => { const t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return qn(q); };
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the joints: those of the recordings, and our own behind them
const N = (n) => BONES.indexOf(n), JOINTS = [...BONES], UP = [...PARENT], put = (n, p) => { JOINTS.push(n); UP.push(p); return JOINTS.length - 1; };
export const V3 = { add, sub, dot, len, unit, cross, mix: mix3, rot, turn, qm, qi, smooth };
export const J = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, L: null, R: null, skirt: [], back: [], tail: [], lock: [], scarf: [] };
for (const [s, n] of [['L', 'left'], ['R', 'right']]) { const g = (k) => N(n + k), a = { sh: g('Shoulder'), up: g('UpperArm'), lo: g('LowerArm'), hand: g('Hand'), thigh: g('UpperLeg'), shin: g('LowerLeg'), foot: g('Foot'), toes: g('Toes') };
  // up0: the upper arm without its own twist (a sleeve at the shoulder); lo1: the forearm with half of the hand's
  a.up0 = put(n + 'Up0', a.sh); a.lo1 = put(n + 'Lo1', a.lo); a.f1 = put(n + 'Fingers', a.hand); a.f2 = put(n + 'Tips', a.f1); a.th = put(n + 'Thumb', a.hand); J[s] = a; }
// chains: what hangs. Eight round the hips, three down the back of the head, a pony tail, a lock before each ear, the bags of a yukata's sleeves, a scarf's end
const chain = (n, k, p) => { const c = []; for (let i = 0; i < k; i++) c.push(put(n + i, i ? c[i - 1] : p)); return c; };
for (let i = 0; i < 8; i++) J.skirt.push(chain('skirt' + i + '_', 3, 0)); for (let i = 0; i < 3; i++) J.back.push(chain('back' + i + '_', 3, 4)); J.tail = chain('tail', 3, 4); for (const s of 'LR') J.lock.push(chain('lock' + s, 2, 4)); for (const s of 'LR') J[s].bag = chain('bag' + s, 2, J[s].lo); J.scarf = chain('scarf', 2, 2);
export const COUNT = JOINTS.length, WIDE = COUNT * 3 + 1;

// ---------------------------------------------------------------- their measures in metres. hip: how high the hip joints are; arm: upper, fore, how long the hand is; foot: heel and ball from the ankle
export const DOWN = 68 * D;        // in the shape the figures are built in, the arms hang this far below the T
const SIZES = {
  F: { hip: 0.850, hipX: 0.076, thigh: 0.400, shin: 0.380, back: [0.112, 0.170, 0.195, 0.070], sh: [0.028, 0.144, 0.115], arm: [0.255, 0.225, 0.160], foot: [-0.052, 0.120, 0.188], head: 1.00, track: 0.50, toe: 5, clear: 0.200 },
  M: { hip: 0.940, hipX: 0.081, thigh: 0.440, shin: 0.420, back: [0.122, 0.185, 0.215, 0.080], sh: [0.030, 0.156, 0.128], arm: [0.285, 0.250, 0.182], foot: [-0.060, 0.140, 0.215], head: 1.06, track: 0.82, toe: 10, clear: 0.218 },
  K: { hip: 0.565, hipX: 0.058, thigh: 0.262, shin: 0.248, back: [0.080, 0.118, 0.135, 0.050], sh: [0.020, 0.100, 0.080], arm: [0.172, 0.152, 0.110], foot: [-0.040, 0.086, 0.136], head: 0.98, track: 0.60, toe: 5, clear: 0.150 },
};
function bodyOf(size) {
  const S = SIZES[size], ank = S.hip - S.thigh - S.shin, off = Array.from({ length: COUNT }, () => [0, 0, 0]), P = [], T = Array.from({ length: COUNT }, () => [0, 0, 0, 1]);
  off[0] = [0, S.hip, 0]; S.back.forEach((y, i) => { off[i + 1] = [0, y, 0]; });
  for (const [k, e] of [['L', 1], ['R', -1]]) { const a = J[k], q = turn(2, -e * DOWN), h = S.arm[2]; off[a.sh] = [e * S.sh[0], S.sh[1], 0]; off[a.up] = off[a.up0] = [e * S.sh[2], 0, 0]; off[a.lo] = [e * S.arm[0], 0, 0]; off[a.hand] = [e * S.arm[1], 0, 0]; off[a.f1] = [e * h * 0.50, 0, 0]; off[a.f2] = [e * h * 0.24, 0, 0]; off[a.th] = [e * h * 0.16, -0.004, h * 0.14]; off[a.thigh] = [e * S.hipX, 0, 0]; off[a.shin] = [0, -S.thigh, 0]; off[a.foot] = [0, -S.shin, 0]; off[a.toes] = [0, -ank * 0.80, S.foot[1]]; for (const j of [a.up, a.up0, a.lo, a.lo1, a.hand, a.f1, a.f2, a.th]) T[j] = q; }
  for (let j = 0; j < COUNT; j++) P[j] = UP[j] < 0 ? off[j].slice() : add(P[UP[j]], rot(T[UP[j]], off[j]));
  // the chains, in the shape the figure is built in: where each link begins, and where the last one ends
  const h = P[4], H = S.head, C = [], W = S.hip, w = size === 'K' ? 0.68 : size === 'M' ? 1.08 : 1; const link = (ids, root, pts, o) => { ids.forEach((j, i) => { P[j] = pts[i]; }); C.push({ ids, root, rest: ids.map((_, i) => sub(pts[i + 1], pts[i])), at: pts[0], ...o }); };
  J.skirt.forEach((ids, i) => { const a = i * PI / 4, r = (x, z) => [cos(a) * x * w, 0, sin(a) * z * w]; link(ids, 0, [add([0, W + 0.075 * w, 0], r(0.140, 0.100)), add([0, W - 0.165 * w, 0], r(0.168, 0.128)), add([0, W - 0.42 * w, 0], r(0.174, 0.132)), add([0, W - 0.73 * w, 0], r(0.174, 0.132))], { stiff: 0.55, drag: 0.42, fall: 0.5, air: 0.30, legs: 0.017 + 0.013 * abs(sin(a)), out: [cos(a), 0, sin(a)], go: unit([cos(a) * 0.25, 0, sin(a)]) }); });
  J.back.forEach((ids, i) => { const x = (i - 1) * 0.056 * H, z = i === 1 ? -0.094 * H : -0.070 * H; link(ids, 4, [0.055, -0.045, -0.145, -0.245].map((y, k) => add(h, [x * (1 - 0.04 * k), y * H, z - 0.006 * k])), { stiff: 0.16, drag: 0.30, fall: 0.9, air: 0.14, back: 0.016 }); });
  link(J.tail, 4, [[0, 0.118, -0.108], [0, 0.082, -0.178], [0, -0.004, -0.196], [0, -0.092, -0.186]].map(p => add(h, p.map(v => v * H))), { stiff: 0.30, drag: 0.16, fall: 0.55, air: 0.16, back: 0.02 });
  J.lock.forEach((ids, i) => { const e = i ? -1 : 1; link(ids, 4, [[e * 0.078, 0.060, 0.020], [e * 0.080, -0.030, 0.030], [e * 0.074, -0.115, 0.044]].map(p => add(h, p.map(v => v * H))), { stiff: 0.25, drag: 0.30, fall: 0.8, air: 0.12, back: 0.012 }); });
  ['L', 'R'].forEach((k) => { const a = J[k], e = k === 'L' ? 1 : -1, p = add(P[a.lo], rot(T[a.lo], [e * S.arm[1] * 0.55, 0, 0])), d = [0.02 * e, -0.80, -0.60], q = S.arm[1] * 0.62; link(a.bag, a.lo, [p, add(p, d, q), add(p, d, q * 2)], { stiff: 0.14, drag: 0.30, fall: 0.9, air: 0.2 }); });
  { const y = P[2][1] + S.back[2] * 0.80, f = size === 'M' ? 0.118 : size === 'F' ? 0.106 : 0.080; link(J.scarf, 2, [[0.045, y, f], [0.050, y - 0.15, f + 0.016], [0.050, y - 0.30, f + 0.012]], { stiff: 0.20, drag: 0.30, fall: 0.8, air: 0.16, back: 0.016 }); }
  return { S, off, P, T, C, ank, size };
}

// ---------------------------------------------------------------- the ways of moving
// of: [[recorded clip, share], ...].  pitch: how far spine, chest, neck and head lean on the whole (degrees, + forward).  turn: chest and head to the left.
// arm L, R: what an arm does instead: { to: where the wrist goes, seen from the shoulder in arm lengths [out, up, ahead], el: where the elbow points, f: where the fingers point, n: where the palm looks, swing: how much of the recorded swing stays }
//   (out: away from the body, on either side.) A list of two is a gesture: it goes from one to the other and back, `beats` times a round
// grip: [knuckles, tips, thumb] in degrees, for both or { L, R }.  step, track: longer or shorter, wider or narrower steps
const EASY = [15, 28, 10], HOLD = [72, 78, 30], FLAT = [8, 14, 6], CELL = [34, 66, 26], PEN = [50, 46, 26], OPEN = [8, 14, -8];
const LOOK = { to: [-0.10, -0.40, 0.56], el: [0.45, -1, -0.10], f: [-0.95, 0.20, 0.16], n: [0.10, 0.62, -0.78], grip: CELL };           // a phone, held before the chest
const EAR = { to: [-0.075, 0.165, 0.200], el: [0.42, -1, 0.02], f: [-0.26, 0.92, -0.36], n: [-0.95, -0.12, -0.22], grip: CELL };
const CARRY = { swing: 0.42, grip: HOLD, still: 1 };            // a bag hangs from this hand
const TALK = [{ to: [0.10, -0.52, 0.48], el: [0.75, -1, -0.35], f: [-0.30, 0.35, 0.90], n: [-0.50, 0.75, 0.10], grip: FLAT }, { to: [0.26, -0.40, 0.56], el: [0.85, -1, -0.20], f: [0.10, 0.45, 0.88], n: [-0.55, 0.80, -0.10], grip: FLAT }];
// a hand that writes a line of signs from `at` on along `by`, and goes back to its beginning with the pencil lifted; [across, up, along]: how big the strokes are, so many of them
const column = (t, at, by, big, many, lift = [0, 0.014, 0]) => { const T = 0.84, down = t < T, s = down ? t / T : 1 - smooth(T, 1, t), a = down ? smooth(0, 0.03, t) * (1 - smooth(T - 0.03, T, t)) : 0, w = many * 2 * PI * t / T, up = down ? 0 : sin(PI * (t - T) / (1 - T)), k = [sin(w), sin(w * 1.62 + 1), sin(w * 0.74 + 2)]; return [0, 1, 2].map(i => at[i] + by[i] * s + big[i] * k[i] * 0.5 * a + lift[i] * up); };
// up from a to b, down again from c to d
const bump = (a, b, c, d, t) => smooth(a, b, t) - smooth(c, d, t);
// at table: where the middle of a cup is in the hand that holds it, and on the table; the end of a fork; when the cup is at the mouth; when who talks has his hand up; how laughing shakes one
const LADLE = [0.95, -0.233, -0.011];            // (the end of a cook's long spoon)
const CUP = [0.55, -0.046, 0.004], CUPAT = [0, 0.734, 0.205], FORK = [0.105 / 0.16, -0.098, 0.018], ROUND = [30, 42, 16], SIP = (t) => bump(0.12, 0.30, 0.54, 0.72, t), RAISED = (t) => bump(0.04, 0.12, 0.54, 0.64, t), LAUGH = (t) => 3.4 * sin(t * 20 * PI) * bump(0.05, 0.15, 0.40, 0.62, t) - 5 * bump(0.02, 0.14, 0.45, 0.70, t) + 2 * sin(t * 2 * PI);
// a cup goes from the table to the mouth (to: where its middle is then, seen from the head) and back. low: how far below its middle its foot is
const DRINK = (to, f, n, low = 0.034) => [{ path: (t, b, S) => { const k = SIP(t), m = add(b.P[4], rot(b.G[4], to.map(v => v * S.head))), from = [-0.045, 0.700 + low * S.arm[2] / 0.16, 0.215]; return [0, 1, 2].map(i => from[i] * (1 - k) + m[i] * k + (i === 2 ? 0.055 : 0) * sin(PI * k)); }, k: (t) => SIP(t) * 0.86 + 0.14 * bump(0.32, 0.42, 0.48, 0.58, t), tip: CUP, flat: 1, el: [0.85, -0.70, -0.28], f: [-0.35, 0.02, 0.94], n: [-0.94, 0, -0.35], grip: ROUND }, { el: [0.52, -1, 0.05], f, n }];
// a flat hand under a tray at the shoulder (the tray stays level: how the hand lies is said as seen in the room)
const TRAY = { to: [0.34, 0.02, 0.44], flat: 1, el: [0.35, -1, -0.10], f: [0.72, 0.06, -0.69], n: [0.02, 1, 0.08], grip: [4, 8, 2] };
// one hand in the other behind the back, clear of a jacket and of a sash's knot (e: 1 the left one, which lies against the back, -1 the right one in it)
const CLASP = (e, grip) => ({ path: (t, f, S) => { const k = 0.6 + 0.4 * S.hip / 0.94; return add(f.P[0], rot(f.G[0], [0.006 * e, (e > 0 ? -0.030 : -0.018) * k, -(e > 0 ? 0.180 : 0.207) * k])); }, tip: [0.50, -0.020, 0], flat: 1, el: [0.80, -0.25, -0.95], f: [-0.88, -0.44, -0.06], n: [0, 0.10, -1], grip });
// one hand laid over the other before the body, low: how somebody stands who waits (e: 1 the left one, which lies over the right one's back)
const BEFORE = (e, grip) => ({ path: (t, f, S) => { const k = 0.6 + 0.4 * S.hip / 0.94; return add(f.P[0], rot(f.G[0], [(e > 0 ? 0.008 : 0.004) * k, (e > 0 ? -0.058 : -0.068) * k, (e > 0 ? 0.186 : 0.158) * k])); }, tip: [0.50, -0.014, 0], flat: 1, el: [0.75, -0.80, -0.30], f: [-0.80, -0.58, e > 0 ? 0.10 : 0.06], n: [0.06, 0.10, -1], grip });
// a hand in the lap of somebody who sits, its palm on what he wears (LAP: how high that is above his hips; up: over the other hand): x to his own side, z ahead of the hips
const LAP = { F: 0.074, M: 0.080, K: 0.080 }, INLAP = (x, z, up, f, grip = [14, 24, 10]) => ({ path: (t, b, S) => { const k = S.hip / 0.94, size = S === SIZES.F ? 'F' : S === SIZES.M ? 'M' : 'K', h = b.P[0]; return [x * k, h[1] + LAP[size] + up * k, h[2] + z * k]; }, tip: [0.50, -0.013, 0], flat: 1, el: [0.04, -1, -0.34], f, n: [-0.06, -1, -0.04], grip });
// a hand on the hip, its fingers ahead
const ONHIP = (e) => ({ path: (t, f, S) => { const k = S.hip / 0.94; return add(f.P[0], rot(f.G[0], [0.174 * e * k, 0.070 * k, 0.022 * k])); }, tip: [0.42, -0.012, 0], flat: 1, el: [1, -0.30, -0.55], f: [-0.22, -0.42, 0.88], n: [-0.96, 0.10, -0.24], grip: [16, 20, 4] });
// a hand in the pocket of his trousers, or of the jacket over them: the hand is in there and goes with the leg, the wrist is at the opening
const INTO = (e) => ({ path: (t, f, S) => { const a = e > 0 ? J.L : J.R, k = S.hip / 0.94; return add(f.P[a.thigh], rot(mixq(f.G[0], f.G[a.thigh], 0.5), [0.024 * e * k, -0.036 * k, 0.004 * k])); }, tip: [0.40, 0, 0], flat: 1, el: [0.80, -0.30, -0.95], f: [-0.26, -0.95, -0.14], n: [-0.80, 0.30, -0.50], grip: [70, 80, 34] });
const M_ = {}; export const NOTES = M_;
export const MOVES = {
  walk:     { of: [['walk', 0.62], ['proud', 0.20], ['rush', 0.18]], pitch: [3, 2, 12, 3], step: 1.16 },
  brisk:    { of: [['walk', 0.40], ['proud', 0.22], ['rush', 0.38]], pitch: [5, 4, 13, 2], step: 1.12 },
  stroll:   { of: [['walk', 1]], pitch: [1, 1, 12, 4], step: 0.86 },
  carry:    { of: [['walk', 0.66], ['rush', 0.34]], pitch: [4, 3, 12, 3], R: CARRY, grip: { L: EASY, R: HOLD } },
  pockets:  { of: [['pockets', 1]], pitch: [1, 3, 14, 6], L: INTO(1), R: INTO(-1) },
  call:     { of: [['phone', 0.8], ['rush', 0.2]], pitch: [3, 2, 12, 5], phoneR: 1, R: EAR },
  texting:  { of: [['walk', 0.8], ['rush', 0.2]], pitch: [2, 4, 18, 27], step: 0.92, R: LOOK },
  shoulder: { of: [['walk', 0.70], ['rush', 0.30]], pitch: [4, 3, 12, 3], L: { to: [-0.12, -0.20, 0.36], el: [0.50, -1, -0.10], f: [-0.60, 0.78, 0.0], n: [-0.10, -0.10, -1], grip: HOLD } },        // one hand on the strap of a bag
  front:    { of: [['monk', 0.75], ['walk', 0.25]], pitch: [1, 1, 11, 6], L: BEFORE(1, [20, 26, 16]), R: BEFORE(-1, [14, 22, 20]) },
  behind:   { of: [['behind', 0.75], ['old', 0.25]], pitch: [9, 14, 24, 6], step: 0.8, L: CLASP(1, [42, 52, 14]), R: CLASP(-1, [24, 34, 10]) },
  old:      { of: [['old', 0.45], ['walk', 0.55]], pitch: [12, 18, 28, 8], step: 0.9, track: 1.1, arm: 8 },
  yukata:   { of: [['walk', 0.8], ['monk', 0.2]], pitch: [1, 1, 11, 5], step: 0.62, track: 0.55, toe: -4 },
  yukataM:  { of: [['walk', 1]], pitch: [0, 1, 12, 4], step: 0.80, toe: 12 },
  fan:      { of: [['walk', 1]], pitch: [1, 1, 11, 3], step: 0.62, track: 0.55, toe: -4, R: [{ to: [-0.04, -0.34, 0.50], el: [0.6, -1, -0.1], f: [-0.75, 0.55, 0.35], n: [0.2, 0.1, -1], grip: HOLD }, { to: [-0.02, -0.28, 0.44], el: [0.6, -1, -0.1], f: [-0.62, 0.74, 0.06], n: [0.45, 0.1, -0.9], grip: HOLD }], beats: 3 },
  skip:     { of: [['skip', 1]], pitch: [3, 2, 10, 0], air: 1 },
  jog:      { of: [['run', 1]], pitch: [8, 8, 16, 4], air: 1, grip: HOLD },
  run:      { of: [['run', 0.45], ['sprint', 0.55]], pitch: [11, 11, 16, 2], air: 1, grip: HOLD },
  // at: just where the wrist is, in the body's own metres: he runs with a paper lantern (its middle at 0.30, 0.72, 0.20) in his left hand
  lantern:  { of: [['run', 0.45], ['sprint', 0.55]], pitch: [8, 8, 16, 1], air: 1, L: { at: [0.30, 0.925, 0.135], el: [0.55, -1, -0.45], f: [0.05, -0.05, 1], n: [-1, -0.15, 0.05], grip: HOLD }, grip: HOLD },
  stand:    { of: [['stand', 1]], pitch: [0, 1, 11, 4] },
  easy:     { of: [['stand', 0.6], ['pocketsStill', 0.4]], pitch: [0, 1, 12, 5], lean: 1, L: { swing: 0.5 }, R: { swing: 0.5 } },        // his weight on one leg
  hands:    { of: [['monkStill', 1]], pitch: [0, 1, 10, 7], L: BEFORE(1, [20, 26, 16]), R: BEFORE(-1, [14, 22, 20]) },
  inPockets: { of: [['pocketsStill', 1]], pitch: [-1, 3, 14, 6], lean: -1, L: INTO(1), R: INTO(-1) },
  folded:   { of: [['folded', 1]], pitch: [-2, 3, 12, 5], lean: 1, grip: EASY },
  akimbo:   { of: [['akimbo', 1]], pitch: [-2, 0, 10, -4], L: ONHIP(1), R: ONHIP(-1) },
  back:     { of: [['behindStill', 1]], pitch: [-1, 1, 10, 2], L: CLASP(1, [42, 52, 14]), R: CLASP(-1, [24, 34, 10]) },
  bag:      { of: [['stand', 1]], pitch: [0, 1, 12, 5], lean: 1, R: CARRY, grip: { L: EASY, R: HOLD } },          // he stands with a bag in his hand
  bent:     { of: [['oldStill', 0.45], ['behindStill', 0.55]], pitch: [10, 18, 26, 6], L: BEFORE(1, [20, 26, 16]), R: BEFORE(-1, [14, 22, 20]) },
  phone:    { of: [['stand', 1]], pitch: [0, 5, 20, 31], lean: 1, R: LOOK, phoneR: 1 },
  phone2:   { of: [['pocketsStill', 0.5], ['stand', 0.5]], pitch: [0, 6, 21, 33], lean: -1, L: INTO(1), R: { ...LOOK, to: [-0.16, -0.46, 0.52] } },
  calling:  { of: [['phoneStill', 1]], pitch: [0, 2, 12, 5], lean: 1, R: EAR },
  // he takes a picture: the phone upright before his eyes, the other hand under it; or held up as high as he can
  photo:    { of: [['stand', 1]], pitch: [-1, -2, 4, -4], R: { to: [-0.17, 0.12, 0.70], el: [0.55, -1, 0.05], f: [-0.93, 0.34, 0.06], n: [0.04, 0.10, -1], grip: CELL }, L: { to: [-0.10, -0.10, 0.60], el: [0.60, -1, 0.0], f: [-0.62, 0.62, 0.42], n: [0.10, 0.62, -0.76], grip: [16, 26, 10] } },
  photoUp:  { of: [['stand', 1]], pitch: [-2, -3, 1, -16], lean: 1, R: { to: [-0.06, 0.52, 0.76], el: [0.75, -1, 0.05], f: [-0.90, 0.42, 0.06], n: [0.04, -0.12, -1], grip: CELL } },
  sky:      { of: [['lookUp', 0.5], ['stand', 0.5]], pitch: [-2, -4, -4, -30] },
  skyHand:  { of: [['lookUp', 0.5], ['monkStill', 0.5]], pitch: [-2, -4, -3, -26], turn: [0, 12], L: { to: [-0.34, -0.12, 0.42], el: [0.55, -1, 0.0], f: [-0.70, 0.62, -0.30], n: [0.1, -0.2, -1], grip: EASY } },
  skyBag:   { of: [['lookUp', 0.5], ['stand', 0.5]], pitch: [-2, -4, -4, -30], R: CARRY, grip: { L: EASY, R: HOLD } },
  point:    { of: [['stand', 1]], pitch: [-3, -3, 0, -22], turn: [-8, -14], R: { to: [0.16, 0.42, 0.84], el: [0.8, -0.7, 0.1], f: [0.02, 0.50, 0.86], n: [-0.72, -0.62, 0.36], grip: [5, 12, 24] } },
  talk:     { of: [['stand', 0.7], ['easy', 0.3]].filter(([k]) => k !== 'easy'), pitch: [1, 2, 13, 2], lean: 1, R: TALK, beats: 2, nod: 5 },
  listen:   { of: [['monkStill', 0.6], ['stand', 0.4]], pitch: [1, 2, 13, 6], lean: -1, nod: 7, tilt: 5, L: BEFORE(1, [20, 26, 16]), R: BEFORE(-1, [14, 22, 20]) },
  heed:     { of: [['stand', 1]], pitch: [1, 2, 13, 6], lean: 1, nod: 6, tilt: -4, L: INTO(1) },                    // so listens a man: one hand in his pocket
  laugh:    { of: [['stand', 1]], pitch: [4, 6, 10, -2], nod: 9, L: { to: [-0.17, 0.06, 0.33], el: [0.45, -1, 0.1], f: [-0.62, 0.77, -0.12], n: [0.1, -0.1, -1], grip: [12, 18, 8] }, tilt: -4 },
  turn:     { of: [['stand', 1]], pitch: [0, 0, 8, 1], turn: [26, 42], lean: -1 },
  wave:     { of: [['waving', 0.3], ['stand', 0.7]], pitch: [0, 0, 8, -3], L: { swing: 0 }, R: [{ to: [0.22, 0.46, 0.46], el: [0.9, -0.5, 0.0], f: [0.30, 0.95, 0.05], n: [0.1, 0.05, 1], grip: FLAT }, { to: [0.06, 0.50, 0.46], el: [0.9, -0.5, 0.0], f: [-0.32, 0.94, 0.05], n: [-0.1, 0.05, 1], grip: FLAT }], beats: 8 },
  // in a train. sit: the feet are where he is put, the seat is SEAT high and its back SEATBACK behind them; the number is how far his hips lean
  sit:      { of: [['stand', 1]], sit: -10, pitch: [-5, 7, 26, 38], L: INLAP(0.070, 0.180, 0, [-0.54, -0.06, 0.84], EASY), R: { to: [-0.20, -0.52, 0.47], el: [0.28, -1, -0.20], f: [-0.93, 0.22, 0.22], n: [0.10, 0.66, -0.74], grip: CELL } },
  doze:     { of: [['stand', 1]], sit: -14, pitch: [-8, 10, 38, 52], tilt: 7, nod: 2, L: INLAP(0.075, 0.185, 0, [-0.50, -0.06, 0.86], EASY), R: INLAP(-0.070, 0.175, 0, [-0.56, -0.06, 0.83], EASY) },
  rest:     { of: [['stand', 1]], sit: -11, pitch: [-6, 6, 20, 5], nod: 1, L: INLAP(0.004, 0.176, 0.030, [-0.92, -0.05, 0.38]), R: INLAP(0.008, 0.170, 0, [-0.90, -0.04, 0.42]) },        // hands in the lap, eyes open
  read:     { of: [['stand', 1]], sit: -9, pitch: [-4, 4, 22, 31], L: { to: [-0.20, -0.43, 0.55], el: [0.30, -1, -0.10], f: [-0.62, 0.62, 0.48], n: [-0.30, 0.42, -0.86], grip: CELL }, R: { to: [-0.20, -0.43, 0.55], el: [0.30, -1, -0.10], f: [-0.62, 0.62, 0.48], n: [-0.30, 0.42, -0.86], grip: CELL } },
  // on a bench out of doors: he leans back and looks up into the blossom; of two side by side the one tells something and the other listens (his neighbour on his left; tellsR, harksR: on his right)
  bask:     { of: [['stand', 1]], sit: -13, slide: 0.04, pitch: [-9, -3, -7, -27], turn: [0, 5], nod: 1.5, L: INLAP(0.004, 0.176, 0.030, [-0.92, -0.05, 0.38]), R: INLAP(0.008, 0.170, 0, [-0.90, -0.04, 0.42]) },
  tells:    { of: [['stand', 1]], sit: -4, slide: 0.08, pitch: [-1, 5, 14, 3], turn: [18, 46], tilt: 3, nod: 5, beats: 2, L: INLAP(0.070, 0.180, 0, [-0.54, -0.06, 0.84], EASY), R: [{ to: [0.04, -0.50, 0.50], el: [0.70, -1, -0.30], f: [-0.45, 0.30, 0.84], n: [-0.50, 0.75, 0.10], grip: FLAT }, { to: [0.18, -0.36, 0.60], el: [0.80, -1, -0.15], f: [-0.05, 0.45, 0.89], n: [-0.55, 0.80, -0.10], grip: FLAT }] },
  harks:    { of: [['stand', 1]], sit: -7, slide: 0.06, pitch: [-3, 6, 16, 5], turn: [14, 42], tilt: -6, nod: 6, L: INLAP(0.004, 0.176, 0.030, [-0.92, -0.05, 0.38]), R: INLAP(0.008, 0.170, 0, [-0.90, -0.04, 0.42]) },
  // ring: how high the ring hangs that this hand holds
  strap:    { of: [['stand', 1]], pitch: [0, 2, 12, 5], lean: 1, L: { ring: 1.80, el: [0.80, -0.55, 0.45], f: [0.02, 1, 0.10], n: [-0.25, -0.10, 1], grip: HOLD }, R: CARRY },
  strapPhone: { of: [['stand', 1]], pitch: [0, 4, 19, 29], lean: -1, L: { ring: 1.80, el: [0.80, -0.55, 0.45], f: [0.02, 1, 0.10], n: [-0.25, -0.10, 1], grip: HOLD }, R: LOOK },
  // at a school desk: its top is DESK high and its middle 0.28 before his feet. slide: how far forward he sits on his chair. path: where the wrist goes in the course of
  // one round; flat: how the hand lies is said as seen in the room, not from his chest; cheek: the hand holds the head (where the wrist is, seen from it)
  write:    { of: [['stand', 1]], sit: 5, slide: 0.10, pitch: [15, 27, 46, 58], turn: [-2, -4], n: 72, R: { path: (t) => column(t, [-0.085, 0.732, 0.205], [0, 0, -0.085], [0.006, 0.002, 0.005], 15), flat: 1, el: [0.90, -0.26, -0.36], f: [-0.62, -0.06, 0.78], n: [-0.88, -0.36, -0.22], grip: PEN }, L: { at: [0.165, 0.728, 0.165], flat: 1, el: [0.90, -0.30, -0.35], f: [-0.80, -0.04, 0.60], n: [-0.04, -1, -0.02], grip: FLAT } },
  chin:     { of: [['stand', 1]], sit: 6, slide: 0.10, pitch: [16, 24, 24, 10], turn: [10, 44], tilt: -9, L: { cheek: [0.052, -0.082, 0.050], el: [0.50, -1, 0.60], f: [-0.10, 1, -0.20], n: [-0.80, 0.30, -0.52], grip: [30, 40, 10] }, R: { at: [-0.085, 0.728, 0.150], flat: 1, el: [0.90, -0.26, -0.35], f: [-0.86, -0.04, 0.50], n: [-0.10, -1, -0.05], grip: EASY } },
  attend:   { of: [['stand', 1]], sit: -4, slide: 0.05, pitch: [2, 8, 14, 1], nod: 2, L: { at: [0.130, 0.728, 0.130], flat: 1, el: [0.80, -0.60, -0.30], f: [-0.85, -0.04, 0.52], n: [-0.04, -1, -0.02], grip: EASY }, R: { at: [-0.120, 0.732, 0.125], flat: 1, el: [0.80, -0.60, -0.30], f: [-0.60, -0.10, 0.80], n: [-0.55, -0.80, -0.15], grip: PEN } },
  // at a table in a café, as high as that desk. path may look at the body (f.P, f.G: where its joints are); k: how far the hand is from the first of two ways of lying to the
  // second; tip: what of the hand goes along the path, seen from the wrist [along the fingers, away from the palm, to the thumb]: a cup, the end of a fork
  chat:     { of: [['stand', 1]], sit: 1, slide: 0.06, pitch: [5, 10, 13, 2], turn: [0, 2], tilt: 3, n: 72, secs: 7, nod: (t) => 3.2 * sin(t * 6 * PI) * RAISED(t) + 1.5 * sin(t * 4 * PI + 1), R: [{ path: (t) => { const k = RAISED(t), b = k * (0.5 - 0.5 * cos(t * 10 * PI)); return [-0.125 - 0.025 * k - 0.055 * b, 0.735 + 0.105 * k + 0.030 * b, 0.135 + 0.050 * k + 0.045 * b]; }, k: (t) => RAISED(t), flat: 1, el: [0.85, -0.72, -0.28], f: [-0.80, -0.04, 0.60], n: [-0.10, -1, 0.05], grip: EASY }, { el: [0.85, -0.90, -0.20], f: [-0.12, 0.34, 0.93], n: [-0.62, 0.72, -0.16] }], L: { at: [0.150, 0.728, 0.115], flat: 1, el: [0.80, -0.60, -0.30], f: [-0.88, -0.04, 0.46], n: [-0.04, -1, -0.02], grip: EASY } },
  hear:     { of: [['stand', 1]], sit: 2, slide: 0.06, pitch: [6, 12, 15, 4], turn: [0, 2], tilt: 5, nod: 5, L: { path: () => CUPAT, tip: CUP, flat: 1, el: [0.80, -0.65, -0.30], f: [-0.35, 0.02, 0.94], n: [-0.94, 0, -0.35], grip: ROUND }, R: { path: () => CUPAT, tip: CUP, flat: 1, el: [0.80, -0.65, -0.30], f: [-0.35, 0.02, 0.94], n: [-0.94, 0, -0.35], grip: ROUND } },
  sip:      { of: [['stand', 1]], sit: 1, slide: 0.05, pitch: [4, 9, 14, 6], n: 80, secs: 9, nod: (t) => 1.2 * sin(t * 4 * PI) - 4 * SIP(t) - 7 * bump(0.34, 0.42, 0.50, 0.60, t), R: DRINK([0, -0.0095, 0.140], [-0.6, 0.48, 0.64], [-0.8, -0.36, -0.48]), L: { at: [0.150, 0.728, 0.125], flat: 1, el: [0.80, -0.60, -0.30], f: [-0.85, -0.04, 0.52], n: [-0.04, -1, -0.02], grip: EASY } },
  wine:     { of: [['stand', 1]], sit: -1, slide: 0.05, pitch: [3, 8, 13, 5], n: 80, secs: 10, nod: (t) => 1.2 * sin(t * 4 * PI) - 5 * SIP(t) - 6 * bump(0.34, 0.42, 0.50, 0.60, t), R: DRINK([0, -0.012, 0.150], [-0.62, 0.42, 0.66], [-0.72, -0.44, -0.54], 0.087), L: { at: [0.165, 0.728, 0.120], flat: 1, el: [0.80, -0.60, -0.30], f: [-0.85, -0.04, 0.52], n: [-0.04, -1, -0.02], grip: EASY } },
  dine:     { of: [['stand', 1]], sit: 4, slide: 0.08, pitch: [8, 14, 20, 20], n: 96, secs: 10, nod: (t) => -17 * bump(0.60, 0.70, 0.94, 1.0, t) - 8 * bump(0.30, 0.38, 0.46, 0.54, t) + sin(t * 8 * PI), R: [{ path: (t, f, S) => { const k = bump(0.27, 0.38, 0.46, 0.57, t), w = t * 12 * PI, low = 1 - k, r = 1 - bump(0.58, 0.66, 0.95, 1.0, t), p = [-0.020 + 0.022 * sin(w) * r, 0.722 + 0.010 * (1 - r) + 0.008 * max(0, sin(w * 1.5)) * r, 0.235 + 0.016 * cos(w * 0.7) * r], m = add(f.P[4], rot(f.G[4], [0, 0.0190 * S.head, 0.094 * S.head])); return [0, 1, 2].map(i => p[i] * low + m[i] * k + (i === 2 ? 0.05 : i === 1 ? 0.02 : 0) * sin(PI * k)); }, k: (t) => bump(0.27, 0.38, 0.46, 0.57, t), tip: FORK, flat: 1, el: [0.90, -0.40, -0.30], f: [-0.56, -0.16, 0.81], n: [-0.62, -0.76, -0.18], grip: PEN }, { el: [0.90, -0.80, -0.10], f: [-0.78, 0.36, 0.50], n: [-0.52, 0.06, -0.85] }], L: { at: [0.165, 0.728, 0.135], flat: 1, el: [0.80, -0.60, -0.30], f: [-0.80, -0.04, 0.60], n: [-0.04, -1, -0.02], grip: EASY } },
  glee:     { of: [['stand', 1]], sit: 7, slide: 0.08, pitch: [12, 16, 11, -3], tilt: -5, n: 60, secs: 5, nod: LAUGH, L: { at: [0.140, 0.728, 0.160], flat: 1, el: [0.85, -0.55, -0.30], f: [-0.92, -0.04, 0.38], n: [-0.04, -1, -0.02], grip: EASY }, R: { cheek: [0.078, -0.047, 0.120], el: [0.60, -1, 0.10], f: [-0.75, 0.62, -0.10], n: [-0.10, 0.10, -1], grip: EASY } },
  gleeM:    { of: [['stand', 1]], sit: 6, slide: 0.08, pitch: [10, 14, 10, -7], tilt: 4, n: 60, secs: 5, nod: LAUGH, L: { at: [0.150, 0.728, 0.150], flat: 1, el: [0.85, -0.55, -0.30], f: [-0.90, -0.04, 0.42], n: [-0.04, -1, -0.02], grip: EASY }, R: { at: [-0.140, 0.735, 0.175], flat: 1, el: [0.85, -0.55, -0.30], f: [-0.72, 0.05, 0.69], n: [-0.55, -0.80, -0.15], grip: ROUND } },
  // in a kitchen, at a counter 0.90 high: he sets out a plate, or stirs in a pan; and who waits at table carries a round tray at his right shoulder, walking or standing
  plate:    { of: [['stand', 1]], exact: 1, pitch: [3, 11, 24, 36], n: 72, secs: 6, nod: (t) => 2 * sin(t * 2 * PI), turn: [0, -3], R: { path: (t) => { const w = t * 2 * PI; return [-0.030 + 0.050 * sin(w * 3) + 0.045 * sin(w), 0.955 + 0.030 * (0.5 + 0.5 * cos(w * 6)), 0.350 + 0.035 * cos(w * 2)]; }, tip: [0.86, -0.030, 0.015], flat: 1, el: [0.90, -0.75, -0.30], f: [-0.42, -0.62, 0.66], n: [-0.50, -0.62, -0.60], grip: PEN }, L: { path: (t) => [0.105 + 0.012 * sin(t * 4 * PI), 0.935, 0.330 + 0.010 * cos(t * 4 * PI)], tip: [0.86, -0.02, 0], flat: 1, el: [0.90, -0.70, -0.30], f: [-0.50, -0.34, 0.80], n: [-0.28, -0.88, -0.30], grip: FLAT } },
  stir:     { of: [['stand', 1]], exact: 1, pitch: [3, 10, 23, 33], n: 60, secs: 4, turn: [0, -3], lean: 1, R: { path: (t) => { const w = t * 6 * PI; return [0.000 + 0.050 * cos(w), 0.968 + 0.004 * sin(w * 2), 0.335 + 0.045 * sin(w)]; }, tip: LADLE, flat: 1, el: [0.95, -0.75, -0.30], f: [0.22, -0.62, 0.75], n: [-0.30, -0.76, -0.58], grip: PEN }, L: { path: (t) => [0.292 + 0.004 * sin(t * 6 * PI), 0.978 + 0.003 * cos(t * 6 * PI), 0.325], tip: [0.50, -0.034, 0], flat: 1, el: [0.95, -0.60, -0.45], f: [-0.10, -0.16, 0.98], n: [-0.06, -0.98, -0.18], grip: HOLD } },
  tray:     { of: [['walk', 0.7], ['proud', 0.3]], pitch: [1, 1, 11, 2], step: 0.98, R: TRAY },
  trayStill: { of: [['stand', 1]], pitch: [0, 0, 11, 3], lean: -1, R: TRAY },
  // before a blackboard (its face 0.50 before her feet): she writes from above to below with her right hand, a book open on her left; then she turns round to the class, and goes on with that
  board:    { of: [['stand', 1]], pitch: [-1, -1, 6, -7], turn: [-7, -13], lean: 1, n: 72, R: { path: (t) => column(t, [-0.215, 1.470, 0.385], [0, -0.20, 0], [0.018, 0.016, 0.0], 13, [0, 0.010, -0.035]), flat: 1, el: [0.85, -0.85, -0.10], f: [-0.28, 0.72, 0.62], n: [-0.55, -0.30, 0.78], grip: PEN }, L: { to: [-0.12, -0.44, 0.50], el: [0.55, -1, -0.35], f: [-0.62, 0.10, 0.78], n: [0.02, 0.95, -0.32], grip: OPEN } },
  lecture:  { of: [['stand', 0.7], ['easy', 0.3]].filter(([k]) => k !== 'easy'), pitch: [0, 0, 9, 3], lean: -1, nod: 3, L: { to: [-0.12, -0.44, 0.50], el: [0.55, -1, -0.35], f: [-0.62, 0.10, 0.78], n: [0.02, 0.95, -0.32], grip: OPEN }, R: [{ to: [0.02, -0.58, 0.42], el: [0.70, -1, -0.35], f: [-0.45, 0.20, 0.87], n: [-0.70, -0.10, 0.30], grip: PEN }, { to: [0.14, -0.46, 0.52], el: [0.80, -1, -0.25], f: [-0.10, 0.36, 0.92], n: [-0.75, 0.10, 0.20], grip: PEN }], beats: 2 },
  // she stands with one hand in the other; somebody comes up behind her, and she looks round over her left shoulder
  glance:   { of: [['monkStill', 1]], pitch: [0, 1, 9, 3], turn: [36, 78], lean: -1, L: BEFORE(1, [20, 26, 16]), R: BEFORE(-1, [14, 22, 20]) }, toGlance: { way: ['hands', 'glance'], secs: 0.85, round: 0 },
  toClass:  { way: ['board', 'lecture'], secs: 1.7, round: 180 }, toBoard: { way: ['lecture', 'board'], secs: 1.7, round: 180 },
};
export const SEAT = 0.42, SEATBACK = 0.45, DESK = 0.70, COUNTER = 0.90;
// the same the other way round: what the left hand did does the right
const mirror = (m) => { const f = (a) => a && [].concat(a).map(o => ({ ...o, ...(o.at && { at: [-o.at[0], o.at[1], o.at[2]] }), ...(o.path && { path: (...q) => { const p = o.path(...q); return [-p[0], p[1], p[2]]; } }) })), one = (a) => a && (a.length > 1 ? a : a[0]); return { ...m, L: one(f(m.R)), R: one(f(m.L)), ...(m.turn && { turn: m.turn.map(v => -v) }), ...(m.tilt && { tilt: -m.tilt }), ...(m.lean && { lean: -m.lean }) }; };
MOVES.chinR = mirror(MOVES.chin); MOVES.tellsR = mirror(MOVES.tells); MOVES.harksR = mirror(MOVES.harks);

// Two together. base: any of the ways above. how: what he does besides, with the hand on the side (L, R) where the other one is:
//   hand, held   hand in hand, a man and a woman side by side SIDE.hand apart: his palm looks back, hers ahead, and they touch
//   lead, led    a grown-up and a child, SIDE.lead apart: she reaches down, it reaches up
//   tell         no hand for the other: his right one helps him talk, over three rounds of steps
//   share, link  two under one umbrella, SIDE.share apart: he holds it between them, she has her hand on his arm
// per: how many metres one round of steps carries (two who hold hands keep step: the same for both). On their way back the other one is on the
// other side of him: the rows of that lie right behind these (rig.move: back)
export const SIDE = { hand: 0.60, lead: 0.62, share: 0.50 };
// An umbrella, always in the left hand (folkrain.js). For each way of holding it: where the fist is, seen from the shoulder in arm lengths [out, up, ahead], and which way the shaft points, both as seen
// in the room.  A before the chest, nearly upright   B at the shoulder, the shaft leaning on it   C a little forward, against the snow   share: between him and somebody on his left   cross: on his right
const SHAFT = { A: [[-0.06, -0.36, 0.50], [-0.10, 1, -0.16]], B: [[0.02, -0.37, 0.31], [-0.145, 0.823, -0.549]], C: [[-0.08, -0.36, 0.44], [-0.06, 1, 0.18]], share: [[0.05, -0.38, 0.42], [0.10, 1, -0.10]], cross: [[-0.36, -0.38, 0.50], [-0.26, 1, -0.10]] };
// (it goes to and fro a little with his steps)
const pole = (hold, times = 1) => { const [to, lean] = SHAFT[hold], lie = (s) => { const d = unit([lean[0] + s, lean[1], lean[2]]), a = hold === 'cross' ? [-0.75, 0, 0.66] : [-0.30, 0, 0.95], f = unit(sub(a, d.map(v => v * dot(a, d)))); return { to, flat: 1, tip: [0.60, -0.028, 0], el: hold === 'cross' ? [0.35, -1, 0.10] : [0.32, -1, -0.28], f, n: cross(f, d), grip: [74, 80, 34] }; }; return [{ ...lie(-0.022), k: (t) => 0.5 + 0.5 * sin(t * 2 * PI * times) }, lie(0.022)]; };
// what one does who needs both hands for it, when one of them has an umbrella
const BOTH = { front: 'walk', behind: 'old', shoulder: 'walk', fan: 'yukata', hands: 'stand', folded: 'easy', akimbo: 'easy', back: 'easy', laugh: 'talk', skyHand: 'sky', listen: 'heed' };
export function under(name, hold) {
  if (/ (share|link) /.test(name)) return name; const base = BOTH[name] || name, M = MOVES[base], to = base + ' under ' + hold; if (MOVES[to]) return to; if (M.way || M.air || M.sit !== undefined) return name;
  MOVES[to] = { ...M, L: pole(hold, M.times), ...(hold === 'C' && { pitch: M.pitch.map((v, i) => v + [1, 1, 3, 5][i]) }) }; return to;
}
const PALM = [0.50, -0.020, 0], swung = ([x, y, z], late, far) => ({ path: (t) => { const a = t * 2 * PI - 1.59 + late; return [x, y + (far ? 0.007 * (1 - cos(2 * a)) : 0), z + far * sin(a)]; }, tip: PALM, flat: 1 });
const JOIN = {
  hand: (late, far) => ({ turn: [1, 2], L: { ...swung([0.300, 0.795, 0.020], late, far), el: [0.42, -0.80, -0.62], f: [0.22, -0.97, 0.10], n: [0.30, 0, -0.95], grip: [30, 38, 12] } }),
  held: (late, far) => ({ turn: [1, 2], L: { ...swung([0.300, 0.795, 0.020], late, far), el: [0.42, -0.80, -0.62], f: [0.36, -0.93, 0.06], n: [0.20, 0, 0.98], grip: [34, 44, 14] } }),
  lead: () => ({ turn: [3, 10], lower: [0, 1, 4, 9], L: { ...swung([0.255, 0.770, 0.040], 0, 0), el: [0.42, -0.80, -0.62], f: [0.26, -0.96, 0.10], n: [0.25, 0, -0.96], grip: [34, 44, 14] } }),
  led: () => ({ turn: [2, 6], lower: [0, 0, -2, -7], L: { ...swung([0.365, 0.770, 0.040], 0, 0), el: [0.30, -1, -0.45], f: [0.80, 0.58, 0.05], n: [-0.10, 0.10, 0.98], grip: [34, 40, 12] } }),
  share: () => ({ turn: [2, 5], L: pole('share'), R: INTO(-1) }), cross: () => ({ turn: [-2, -5], L: pole('cross'), R: INTO(-1) }),
  link: () => ({ turn: [2, 5], L: { to: [0.20, -0.27, 0.22], flat: 1, el: [0.25, -1, -0.50], f: [0.80, 0.02, 0.60], n: [0.05, -1, 0.10], grip: [34, 46, 12] } }),
  tell: () => ({ times: 3, R: [{ path: (t, f, S) => { const k = bump(0.06, 0.16, 0.52, 0.64, t), b = k * (0.5 - 0.5 * cos(t * 12 * PI)), q = S.arm[0] + S.arm[1], u = f.P[J.R.up], h = f.P[J.R.hand], w = [min(h[0], -S.clear - 0.02), h[1], h[2]], T = [u[0] - (0.10 + 0.13 * b) * q, u[1] - (0.50 - 0.11 * b) * q, u[2] + (0.50 + 0.06 * b) * q]; return mix3(w, T, k); }, k: (t) => bump(0.06, 0.16, 0.52, 0.64, t), flat: 1, el: [0.70, -0.85, -0.45], f: [-0.05, -0.90, 0.42], n: [-0.95, 0.05, 0.10], grip: FLAT }, { el: [0.75, -1, -0.30], f: [-0.22, 0.36, 0.90], n: [-0.50, 0.78, 0.10] }] }),
};
export function joined(base, how, side = 'L', per = 0) {
  if (how === 'tell') side = 'L'; const name = [base, how, side, per || ''].join(' ').trim(); if (MOVES[name]) return name; const B = MOVES[base], go = B.of[0][0] !== 'stand' && B.of[0][0] !== 'lookUp';
  // (they swing a little, as his arm would by itself: with his other foot)
  const { lower, ...j } = JOIN[how === 'share' && side === 'R' ? 'cross' : how]((how === 'hand') === (side === 'L') ? 0 : PI, go && per ? 0.045 : 0), m = { ...B, ...j, ...(per && { per }), ...(lower && { pitch: B.pitch.map((v, i) => v + lower[i]) }) };
  MOVES[name] = side === 'R' && how !== 'share' ? mirror(m) : m; if (go && how !== 'tell') MOVES[name].back = [base, how, side === 'L' ? 'R' : 'L', per]; return name;
}

// With a bag at his side, any of the ways above whose arm there is free. bag: it hangs at his right hip, and that arm goes past it outside;
// tote: from the left shoulder, the hand on its handles; coat: what he carries in his hand is kept clear of a long coat
const HANDLE = { to: [0.067, -0.146, 0.238], el: [0.50, -1, -0.30], f: [-0.50, 0.80, 0.10], n: [-0.24, -0.16, -0.96], tip: [0.50, -0.022, 0], grip: HOLD }, FREE = /^(walk|proud|rush|old|stand|lookUp|phone|phoneStill)$/;
export function laden(name, what) {
  const M = MOVES[name], k = what === 'tote' ? 'L' : 'R', to = name + ' ' + what; if (MOVES[to]) return to;
  if (M.way || M.sit !== undefined || (M[k] && M[k].swing === undefined) || !FREE.test(M.of[0][0])) return name; MOVES[to] = { ...M, ...(what === 'bag' ? { past: k } : what === 'coat' ? { wide: 1 } : { L: HANDLE }) }; return to;
}

// Some run side by side, a few metres apart, and throw each other a ball (goes() in folk.js moves them).  passing('L', i)  ->  how the one runs whose friend is on his left, at step i of a catch and a throw:
//   0 his hands are up before him and wait for it    3 it is between them, before his chest    6 his arms are stretched out after it    (grasped(g) says which step)
// The legs are the same in all of them: he may go from any step to any other at every moment of his stride.  rig(size).ball(name, t): where its middle is then (or would be), t in rounds
export const BALL = 0.15;
const GRASP = [-1, -0.6, -0.25, 0, 0.35, 0.7, 1], from3 = (g, wait, held_, gone) => g < 0 ? mix3(held_, wait, -g) : mix3(held_, gone, g), ballOf = (f, g) => add(f.P[2], rot(f.G[2], from3(g, [0, 0.115, 0.385], [0, 0.010, 0.262], [0, 0.120, 0.600])));
const grasp = (e, g) => { const o = unit(from3(g, [0.74, -0.10, -0.66], [0.84, -0.16, -0.52], [0.66, -0.16, -0.74])), r = BALL * from3(g, [1.22, 0, 0], [1, 0, 0], [0.86, 0, 0])[0]; return { path: (t, f) => add(ballOf(f, g), rot(f.G[2], [o[0] * e * r, o[1] * r, o[2] * r])), tip: [0.46, -0.020, 0], el: from3(g, [0.80, -0.80, -0.25], [0.95, -0.72, -0.35], [0.60, -0.95, -0.10]), f: from3(g, [-0.05, 0.96, 0.28], [-0.06, 0.86, 0.52], [-0.04, 0.52, 0.86]), n: o.map(v => -v), grip: from3(g, [12, 18, 4], [20, 26, 4], [8, 12, 0]) }; };
export const grasped = (g) => GRASP.reduce((b, v, i) => (Math.abs(v - g) < Math.abs(GRASP[b] - g) ? i : b), 0);            // which step is nearest to g: -1 waits, 0 has it, 1 has thrown it
export function passing(side, i) { const name = `pass ${side} ${i}`, e = side === 'L' ? 1 : -1, g = GRASP[i]; MOVES[name] ||= { of: [['sprint', 1]], pitch: [13, 14, 17, 0], air: 1, turn: [e * (32 + 10 * max(0, g)), e * (56 + 6 * max(0, g))], L: grasp(1, g), R: grasp(-1, g), ball: g }; return name; }

// One carries another on his back.  onBack(a, b, { still, left, asleep, robe, u })  ->  [what a does, what b does], for sizes a and b; both stand at the same place, and where b sits is taken
// from a's own steps (sits, astride).
//   still: they stand; 'sky': they stand and look up;  robe: a goes in a yukata;  left: 1 if b's face lies at a's left shoulder, -1 at his right;  u: how much bigger a is than b, where both are drawn
//   with one and the same body (far off)
// GIRTH: how thick they are with their clothes on: behind and before the spine, half of the waist, round a knee, under a thigh
const GIRTH = { F: { back: 0.098, front: 0.108, side: 0.160, knee: 0.054, thigh: 0.084 }, M: { back: 0.112, front: 0.118, side: 0.172, knee: 0.062, thigh: 0.092 }, K: { back: 0.078, front: 0.082, side: 0.118, knee: 0.044, thigh: 0.060 } };
const LIFT = { K: 0.035, F: 0.005, M: 0.005 };
// how somebody carries himself as he goes: how far his hips turn, how far they sink on the side of the leg that swings, how far his shoulders turn the other way (degrees), how far he goes aside
// over the leg he stands on, how much deeper he sinks at each step than it was recorded
const GAIT = { F: [6.5, 3.4, 4.5, 0.015, 1.2], M: [5.5, 2.2, 5, 0.017, 1.2], K: [6.5, 2.4, 5, 0.013, 1.2] };
// where b sits on a (c: a's joints at this moment): his trunk, and each leg from hip to knee
function sits(c, by, size, left, u) {
  const S = SIZES[size], A = SIZES[by], G = GIRTH[by], g = GIRTH[size], kid = size === 'K', Q = c.G[2], big = (v) => v.map(x => x * u), lean = kid ? [-18, -4, 9] : [-26, -8, 12], q = [0, 1, 2].map(i => qm(Q, turn(0, lean[i] * D)));
  q[2] = qm(q[2], turn(2, -left * 4 * D)); const P = [], sh = add(big(c.P[2]), rot(Q, [left * (kid ? 0.012 : 0.022), A.sh[1] * u + LIFT[size], -(G.back * u + g.front)])); P[2] = sub(sh, rot(q[2], [0, S.sh[1], 0])); P[1] = sub(P[2], rot(q[1], [0, S.back[1], 0])); P[0] = sub(P[1], rot(q[0], [0, S.back[0], 0]));
  const d = rot(c.G[0], [0, 0, 1]), Y = turn(1, atan2(d[0], d[2])), mid = big(c.P[0]), leg = (e) => { const hip = add(P[0], rot(q[0], [e * S.hipX, 0, 0])), h = rot(qi(Y), sub(hip, mid)), dx = e * (G.side * u + g.knee) - h[0], dy = kid ? 0.085 : 0.045, dz = sqrt(max(0.01, S.thigh * S.thigh - dx * dx - dy * dy)); return [hip, add(hip, rot(Y, [dx, dy, dz]))]; };
  return { q, P, Y, L: leg(1), R: leg(-1) };
}
// his palms under the other's thighs, near the seat; the arms go down outside them
const UNDER = (e, b, left, u) => ({ path: (t, f, S) => { const by = S === SIZES.F ? 'F' : S === SIZES.M ? 'M' : 'K', [h, k] = sits(f, by, b, left, u)[e > 0 ? 'L' : 'R'], p = mix3(h, k, b === 'K' ? 0.10 : 0.20); return [p[0] + e * 0.004, p[1] - GIRTH[b].thigh, p[2]].map(v => v / u); }, tip: [0.56, -0.022, 0], flat: 1, el: b === 'K' ? [0.90, -0.80, 0.50] : [0.70, -0.30, -0.90], f: [-0.66, -0.06, -0.74], n: [0.16, 1, -0.10], grip: [20, 30, 10] });
export function onBack(a, b, { still = false, left = 1, asleep = false, robe = false, u = 1 } = {}) {
  const kid = b === 'K', sky = still === 'sky', on = [left > 0 ? 'L' : 'R', ...(sky ? ['sky'] : still ? ['still'] : robe ? ['robe'] : []), ...(u === 1 ? [] : [u.toFixed(3)])].join(' '), bear = `bear ${b} ${on}`, borne = `borne ${a} ${on}` + (asleep ? ' asleep' : '');
  MOVES[bear] ||= { of: still ? [['stand', 1]] : [['old', 0.35], ['walk', 0.65]], hips: kid ? 5 : 10, pitch: sky ? (kid ? [10, 13, 1, -24] : [18, 23, 8, -14]) : kid ? [13, 19, 18, 3] : [22, 30, 24, 3], tilt: left * (kid ? 3 : 5), step: robe ? 0.50 : kid ? 0.80 : 0.62, track: robe ? 0.55 : 1.15, ...(robe && { toe: a === 'M' ? 6 : -4 }), L: UNDER(1, b, left, u), R: UNDER(-1, b, left, u) };
  MOVES[borne] ||= { of: [['stand', 1]], on: [a, bear, u], left, asleep, sky }; return [bear, borne];
}

// ---------------------------------------------------------------- one movement on one body
// a leg from the hip to where its foot is (f.to1, f.foot1 the left, f.to-1, f.foot-1 the right), the knee over the toes
function stride(B, f, a, e) {
  const { S } = B, H = f.P[a.thigh], A = f['to' + e], L1 = S.thigh, L2 = S.shin, q = f['foot' + e], fw = rot(q, [0, 0, 1]), pel = rot(f.G[0], [0, 0, 1]); let d = sub(A, H), l = len(d); const most = (L1 + L2) * 0.9985; if (l > most) { d = d.map(v => v * most / l); l = most; } const u = unit(d), x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = sqrt(max(0, L1 * L1 - x * x)); let pole = unit(add([fw[0], 0, fw[2]], pel, 0.8)); pole = unit(sub(pole, u.map(v => v * dot(pole, u))));
  leg(B, f, a, add(add(H, u, x), pole, h), add(H, d), q, (y) => { const z = unit(sub(pole, y.map(v => v * dot(pole, y)))); return basis(cross(y, z), y, z); });
}
// its bones, once one knows where the knee and the ankle are.  axes: how a bone lies that points down along -y
function leg({ off, ank }, f, a, kn, an, q, axes) {
  f.G[a.thigh] = axes(unit(sub(f.P[a.thigh], kn))); f.G[a.shin] = axes(unit(sub(kn, an))); f.G[a.foot] = q; f.P[a.shin] = kn; f.P[a.foot] = an;
  const bl = add(an, rot(q, off[a.toes])), fy = rot(q, [0, 0, 1]), p = asin(max(-1, min(1, fy[1]))), low = bl[1] - ank * 0.2; f.P[a.toes] = bl; f.G[a.toes] = p < 0 ? qm(q, turn(0, p * (1 - smooth(0.02, 0.09, low) * 0.7))) : q;
}
// an arm from the shoulder to where its wrist is, the elbow towards el, the hand as hq
function armTo({ S }, f, a, e, W, el, hq) {
  const from = f.P[a.up], L1 = S.arm[0], L2 = S.arm[1]; let d = sub(W, from), l = len(d); const most = (L1 + L2) * 0.997; if (l > most) { d = d.map(v => v * most / l); l = most; } l = max(l, abs(L1 - L2) + 0.02); const u = unit(d), x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = sqrt(max(0, L1 * L1 - x * x)); const o = unit(sub(el, u.map(v => v * dot(el, u)))), E = add(add(from, u, x), o, h), T = add(from, u, l), axes = (dir) => { const X = dir.map(v => v * e); let z = o.map(v => -v); z = unit(sub(z, X.map(v => v * dot(z, X)))); return basis(X, cross(z, X), z); };
  f.G[a.up] = axes(unit(sub(E, from))); f.G[a.lo] = axes(unit(sub(T, E))); f.P[a.lo] = E; f.P[a.hand] = T; f.G[a.hand] = hq;
}
// and what goes with it: the forearm turns with the hand, half way along it; the sleeve at the shoulder does not turn at all; the fingers close
function follow({ off }, f, a, e, [c1, c2, ct]) {
  const r = qm(qi(f.G[a.lo]), f.G[a.hand]), tw = qn([r[0], 0, 0, r[3] || 1e-6]), t2 = tw[3] < 0 ? tw.map(v => -v) : tw, half = mixq([0, 0, 0, 1], t2, 0.5); f.G[a.lo1] = qm(f.G[a.lo], half); f.P[a.lo1] = f.P[a.lo]; const base = qm(f.G[a.sh], turn(2, -e * DOWN)), ax = rot(base, [e, 0, 0]), now = rot(f.G[a.up], [e, 0, 0]); f.G[a.up0] = qm(between(unit(ax), unit(now)), base); f.P[a.up0] = f.P[a.up];
  const q = f.G[a.hand]; f.P[a.f1] = add(f.P[a.hand], rot(q, off[a.f1])); f.G[a.f1] = qm(q, turn(2, -e * c1 * D)); f.P[a.f2] = add(f.P[a.f1], rot(f.G[a.f1], off[a.f2])); f.G[a.f2] = qm(f.G[a.f1], turn(2, -e * c2 * D)); f.P[a.th] = add(f.P[a.hand], rot(q, off[a.th])); f.G[a.th] = qm(qm(q, turn(2, -e * ct * D)), turn(1, e * ct * 0.5 * D));
}
// as the card wants it: how each joint has moved from where it was when the figure was built
const rows = (B, F) => { const n = F.length, X = new Float32Array(n * WIDE * 4); F.forEach((f, i) => { for (let j = 0; j < COUNT; j++) { const [x, y, z, w] = qm(f.G[j], qi(B.T[j])), r = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]], b = B.P[j], flat = f.flat?.[j]; for (let k = 0; k < 3; k++) { const o = (i * WIDE + j * 3 + k) * 4; if (flat) r[k][2] *= flat; X[o] = r[k][0]; X[o + 1] = r[k][1]; X[o + 2] = r[k][2]; X[o + 3] = f.P[j][k] - dot(r[k], b); } } }); if (X.some(v => v !== v)) throw new Error('folk: broken numbers in a movement'); return X; };
function work(B, name) {
  const { S, off, size, ank } = B, M = MOVES[name], K = M.of.map(([c, w]) => [clip(c), w]), far = K[0][0].far > 0, times = far && M.times || 1, n = far ? 32 * times : M.n || (M.beats > 2 ? 60 : M.beats ? 40 : 24), sum = K.reduce((a, k) => a + k[1], 0), kid = size === 'K';
  const pick = (c, t) => { const u = ((t % 1) + 1) % 1 * c.n, i = floor(u) % c.n, j = (i + 1) % c.n, f = u - floor(u); return { q: (b) => { const g = (e) => [c.q[(e * BONES.length + b) * 4], c.q[(e * BONES.length + b) * 4 + 1], c.q[(e * BONES.length + b) * 4 + 2], c.q[(e * BONES.length + b) * 4 + 3]]; return mixq(g(i), g(j), f); }, x: [0, 1, 2].map(k => c.x[i * 3 + k] * (1 - f) + c.x[j * 3 + k] * f) }; };
  const F = Array.from({ length: n }, (_, i) => { const L = K.map(([c, w]) => [pick(c, i / n * times), w / sum]), q = BONES.map((_, b) => { let r = L[0][0].q(b), s = L[0][1]; for (const [p, w] of L.slice(1)) { s += w; r = mixq(r, p.q(b), w / s); } return r; }); return { q, x: [0, 1, 2].map(k => L.reduce((a, [p, w]) => a + p.x[k] * w, 0)), t: i / n }; });
  const secs = M.secs || K.reduce((a, [c, w]) => a + c.secs * w / sum, 0) * (kid && far ? 0.82 : 1) * times;
  // from turns against the parent to turns in the world, and where every joint is
  const stand = (f) => { const G = [], P = []; for (let j = 0; j < BONES.length; j++) { const p = PARENT[j]; G[j] = p < 0 ? f.q[j] : qm(G[p], f.q[j]); P[j] = p < 0 ? [f.x[0] * S.hip, f.x[1] * S.hip, f.x[2] * S.hip] : add(P[p], rot(G[p], off[j])); } f.G = G; f.P = P; };
  const lean = (q) => { const d = rot(q, [0, 1, 0]); return atan2(d[2], d[1]); }, yaw = (q) => { const d = rot(q, [0, 0, 1]); return atan2(d[0], d[2]); }, mean = (g) => F.reduce((a, f) => a + g(f), 0) / n;
  for (const f of F) stand(f);
  // held as we want it: how the back, the neck and the head lean on the whole; the movement round that stays
  const [tc, th] = M.turn || [0, 0], want = [M.sit || M.hips || 0, M.pitch[0], M.pitch[1], M.pitch[2], M.pitch[3]], aim = [0, tc * 0.45, tc, (tc + th) * 0.6, th];
  { const dp = [0, 1, 2, 3, 4].map(j => (j ? want[j] * D : 0) - mean(f => lean(f.G[j]))), dy = [0, 1, 2, 3, 4].map(j => aim[j] * D - mean(f => yaw(f.G[j]))); for (const f of F) { const g = f.G.slice(0, 5), nod = typeof M.nod === 'function' ? M.nod(f.t) * D : M.nod ? (sin(f.t * 4 * PI) * 0.5 + sin(f.t * 10 * PI + 1) * 0.3) * M.nod * D : 0; for (let j = 0; j < 5; j++) { let q = qm(turn(1, dy[j]), g[j]); q = qm(q, turn(0, dp[j] + (j === 4 ? nod : j === 3 ? nod * 0.4 : 0))); if (j === 4 && M.tilt) q = qm(q, turn(2, M.tilt * D)); g[j] = q; } if (kid || size === 'F') g[0] = mixq(turn(1, yaw(g[0])), g[0], 0.8);
      f.q[0] = g[0]; for (let j = 1; j < 5; j++) f.q[j] = qm(qi(g[PARENT[j]]), g[j]); stand(f); } }
  const legs = [['L', 1], ['R', -1]].map(([k, e]) => ({ a: J[k], e }));
  // the hips go over to one side when the weight is on one leg
  if (M.lean) for (const f of F) { f.x[0] += M.lean * 0.030; f.q[0] = qm(turn(2, M.lean * 2.5 * D), f.q[0]); f.q[1] = qm(turn(2, -M.lean * 4 * D), f.q[1]); stand(f); }

  // sitting: the hips on the seat, the back against the wall behind it
  const sit = M.sit && { y: SEAT + { F: 0.090, M: 0.098, K: 0.064 }[size], z: -SEATBACK + { F: 0.140, M: 0.146, K: 0.110 }[size] + (M.slide || 0) }; if (sit) for (const f of F) { f.x = [f.x[0] * 0.2, sit.y / S.hip, sit.z / S.hip]; stand(f); }

  // ---- legs. The actor's shoes stood on the floor at an angle of their own: what he does when he just stands is flat
  const flat = once('folk flat', () => { const c = clip('stand'), o = {}; for (const { a, e } of legs) { let s = 0, y = 0; for (let i = 0; i < c.n; i++) { const g = (b) => Array.from(c.q.slice((i * BONES.length + b) * 4, (i * BONES.length + b) * 4 + 4)), q = qm(qm(qm(g(0), g(a.thigh)), g(a.shin)), g(a.foot)), d = rot(q, [0, 0, 1]); s += atan2(d[1], hypot(d[0], d[2])) / c.n; y += e * atan2(d[0], d[2]) / c.n; } o[e] = [s, y]; } return o; });
  const reach1 = K.reduce((s, [c, w]) => s + c.far * w / sum, 0) * S.hip, step = M.per ? M.per / reach1 : (M.step || 1) * (kid ? 1.04 : 1), track = (M.track || 1) * S.track * (far ? 1 : 1.12), toe = (M.toe ?? S.toe) * D, tip = [S.foot[2] - S.foot[1]];
  for (const { a, e } of legs) { const my = mean(f => e * yaw(f.G[a.foot])); for (const f of F) { let q = qm(f.G[a.foot], turn(0, flat[e][0])); q = qm(turn(1, e * (toe - my)), q); const d = rot(q, [0, 0, 1]), roll = rot(q, [1, 0, 0]); q = qm(turn(2, -asin(roll[1]) * 0.6), q); f['foot' + e] = q; const A = f.P[a.foot]; f['to' + e] = [e * max(0.035 * (S.hip / 0.85), e * (A[0] - 0) * track), A[1], A[2] * step]; } }
  if (!far) { const zm = mean(f => (f.to1[2] + f['to-1'][2]) / 2); for (const { e } of legs) { const c = [0, 1, 2].map(k => mean(f => f['to' + e][k])), q0 = turn(1, e * toe * (e === M.lean ? 1 : 1.8)); if (M.lean && e !== M.lean) { c[2] += 0.055 * S.hip; c[0] += e * 0.02; } c[2] += -0.036 * S.hip - zm; for (const f of F) { f['to' + e] = [c[0], ank, c[2]]; f['foot' + e] = q0; } } }
  // (a child's feet do not reach the floor)
  if (sit) for (const { e } of legs) for (const f of F) { f['to' + e] = [e * S.hipX * (size === 'M' ? 1.05 : 0.80), kid ? max(ank, sit.y - S.shin * 0.985) : ank, kid ? sit.z + S.thigh * 0.99 : -0.036 * S.hip]; f['foot' + e] = kid ? turn(0, 12 * D) : turn(1, e * toe * 0.7); }
  // the toes: flat on the ground while the heel comes up
  const pts = (f, e, dy = 0) => { const q = f['foot' + e], A = f['to' + e], hl = add(A, rot(q, [0, -ank, S.foot[0]])), bl = add(A, rot(q, [0, -ank, S.foot[1]])); return [hl, bl]; };
  // every moment stands on the ground (someone who sits is where he is; someone who runs is in the air in between: he is only set down as a whole)
  if (!sit) { const low = F.map(f => min(...legs.flatMap(({ e }) => pts(f, e).map(p => p[1])))), all = min(...low), k = 2; F.forEach((f, i) => { let y = 0, w = 0; for (let d = -k; d <= k; d++) { const g = k + 1 - abs(d); y += low[(i + d + n) % n] * g; w += g; } const dy = M.air ? all : far ? y / w : 0; for (const { e } of legs) f['to' + e][1] -= dy; f.x[1] -= dy / S.hip; if (!far) f.x[1] = min(f.x[1], 1) - 0.004; stand(f); }); }
  // which foot stands: it is low, and moves back under the body about as fast as he walks on (a foot that swings passes a finger's breadth above the ground)
  let carry = far ? reach1 * step * times : 0;
  if (far && !M.air) { const on = legs.map(({ e }) => { const Q = F.map(f => pts(f, e)), low = Q.map(([h, b]) => h[1] < b[1] ? 0 : 1), go = Q.map((q, i) => { const k = low[i], a = Q[(i - 1 + n) % n][k][2], b = Q[(i + 1) % n][k][2]; return (a - b) / 2 * n; }), up = Q.map((q, i) => q[low[i]][1]); return { e, Q, go, W: go.map((v, i) => (1 - smooth(0.02, 0.05, up[i])) * smooth(0.45, 0.70, v / carry)) }; });
    let s = 0, w = 0; for (const o of on) o.go.forEach((v, i) => { s += v * o.W[i]; w += o.W[i]; }); carry = s / w;
    // it stays where it is: what is left of its sliding is taken out, softly in and softly out
    for (const { e, Q, W } of on) for (let c = 0; c < times; c++) { let i0 = -1, best = 0; for (let i = c * 32; i < c * 32 + 32; i++) if (W[i] > 0.4 && (times < 2 || !(W[(i - 1 + n) % n] > 0.4))) { let m = 0; while (m < n && W[(i + m) % n] > 0.4) m++; if (m > best) { best = m; i0 = i; } } if (i0 < 0) continue; const run = Array.from({ length: best }, (_, k) => (i0 + k) % n), z = run.map((i) => { const [h, b] = Q[i], k = smooth(-0.02, 0.02, h[1] - b[1]); return h[2] * (1 - k) + (b[2] - (S.foot[1] - S.foot[0])) * k; }), z0 = z.reduce((a, v, k) => a + v + k * carry / n, 0) / best, err = new Array(n).fill(0); run.forEach((i, k) => { err[i] = z0 - k * carry / n - z[k]; }); for (let k = 1; k < 6; k++) { const g = 1 - smooth(0, 6, k); err[(run[best - 1] + k) % n] += err[run[best - 1]] * g; err[(run[0] - k + n) % n] += err[run[0]] * g; } F.forEach((f, i) => { f['to' + e][2] += err[i]; }); (M_.slide ||= {})[name + size + e] = [best, max(...run.map(i => abs(err[i])))]; } }
  // ---- and how he carries himself on them: his hips turn with the leg ahead and sink on the side of the leg that swings, his shoulders turn the other way, his head looks ahead; his weight goes
  // over the leg he stands on, and he sinks a little at every step. (What was recorded has little of it left once several are mixed.)  fore: 1 when his left foot is ahead, over: 1 when he stands on his left
  let fore = null; if (far && !M.air) { let c = 0, s = 0; for (const f of F) { const w = 2 * PI * times * f.t, d = f.to1[2] - f['to-1'][2]; c += d * cos(w); s += d * sin(w); } const p0 = atan2(s, c); fore = (f, late = 0) => cos(2 * PI * times * f.t - p0 - late);
    const k = min(1.1, M.step || 1), [ht, hs, ct, side, deep] = GAIT[size], over = (f, late = 0) => fore(f, PI / 2 + late), top = max(...F.map(f => f.x[1])), mid = [0, 1, 2, 3, 4].map(j => mean(f => yaw(f.G[j]))), xm = mean(f => f.x[0]);
    for (const f of F) { const h = -ht * k * fore(f, 0.15), b = ct * k * fore(f, 0.30), g = [h, (h + b) / 2, b, b * 0.4, b * 0.1].map((v, j) => qm(turn(1, mid[j] + v * D - yaw(f.G[j])), f.G[j])), r = hs * k * over(f, -0.35) * D; g[0] = qm(turn(2, r), g[0]); g[1] = qm(turn(2, r * 0.4), g[1]);
      f.q[0] = g[0]; for (let j = 1; j < 5; j++) f.q[j] = qm(qi(g[PARENT[j]]), g[j]); f.x = [xm + side * k * over(f) / S.hip, top - 0.0035 - (top - f.x[1]) * deep, f.x[2]]; stand(f); }
    // when the other foot comes down in front of him, he is on the ball of this one already
    for (const f of F) for (const { e } of legs) { const b = [0, -ank, S.foot[1]], q = f['foot' + e], h = 10 * k * smooth(0.35, 1, -e * fore(f, 0)) * smooth(-55 * D, -25 * D, asin(rot(q, [0, 0, 1])[1])) * D; if (h < 0.002) continue; const n = qm(q, turn(0, h)); f['to' + e] = add(f['to' + e], sub(rot(q, b), rot(n, b))); f['foot' + e] = n; } }
  for (const f of F) for (const { a, e } of legs) stride(B, f, a, e);

  // ---- arms
  // (an arm that is free swings with the other side's foot, as far as `arm` says, in degrees to either side of a little behind him; back: how the upper arm is turned for that)
  const arms = [['L', 1], ['R', -1]], back = {}; if (fore && !/pocket|monk|behind/i.test(M.of[0][0])) for (const [k, e] of arms) { const a = J[k], A = F.map(f => { const d = rot(qm(qm(f.G[2], f.q[a.sh]), f.q[a.up]), [e, 0, 0]); return atan2(d[2], -d[1]); }), m = A.reduce((s, v) => s + v / n, 0) + 6 * D, w = (i) => 2 * PI * times * F[i].t, c = A.reduce((s, v, i) => s + 2 / n * v * cos(w(i)), 0), d = A.reduce((s, v, i) => s + 2 / n * v * sin(w(i)), 0), most = (M.arm ?? 12 * (M.step || 1)) * (kid ? 1.2 : 1) * D;
    back[k] = F.map((f, i) => [].concat(M[k] || [])[0]?.swing !== undefined ? m : m + e * most * fore(f, 0.18) + c * cos(w(i)) + d * sin(w(i))); }
  for (const [k, e] of arms) { const a = J[k], two = [].concat(M[k] || []), m = two[0], grip = m?.grip || (Array.isArray(M.grip) ? M.grip : M.grip?.[k]) || EASY, reach = S.arm[0] + S.arm[1], mq = {}; for (const b of [a.sh, a.up, a.lo, a.hand]) { let q = F[0].q[b]; F.forEach((f, i) => { if (i) q = mixq(q, f.q[b], 1 / (i + 1)); }); mq[b] = q; }
    for (const [i, f] of F.entries()) { if (m && m.swing !== undefined) for (const b of [a.sh, a.up, a.lo, a.hand]) f.q[b] = mixq(mq[b], f.q[b], m.swing); for (const b of [a.sh, a.up, a.lo, a.hand]) { const p = PARENT[b]; f.G[b] = qm(f.G[p], b === a.sh && m?.ring ? qm(turn(2, e * 22 * D), f.q[b]) : f.q[b]); if (b === a.up && back[k]) f.G[b] = qm(turn(0, back[k][i]), f.G[b]); f.P[b] = add(f.P[p], rot(f.G[p], off[b])); }
      if (!m) f.G[a.hand] = qm(f.G[a.hand], turn(0, 24 * D));          // (a hand that just hangs shows a little of its back in front)
      let W = null, el = null, hq = null; const C = f.G[2], from = f.P[a.up];
      if (m && (m.to || m.ring || m.at || m.path || m.cheek)) { const L = two, hd = m.cheek ? f.G[4] : C, u = m.k ? m.k(f.t) : L.length > 1 ? 0.5 - 0.5 * cos(f.t * 2 * PI * M.beats + 0.4 * sin(f.t * 2 * PI)) : 0, g = (key) => L.length > 1 ? mix3(L[0][key], L[1][key], u) : L[0][key], out = (v) => m.flat ? [v[0] * e, v[1], v[2]] : rot(hd, [v[0] * e, v[1], v[2]]); W = m.path ? m.path(f.t, f, S) : m.at || (m.cheek ? add(f.P[4], out(m.cheek), S.head) : m.ring ? [from[0] + e * 0.02, m.ring - S.arm[2] * 0.52, from[2] + 0.13] : add(from, out(g('to')), reach)); el = out(g('el')); const fd = unit(out(g('f'))); let nn = out(g('n')); nn = unit(sub(nn, fd.map(v => v * dot(nn, fd)))); const x = fd.map(v => v * e), y = nn.map(v => -v); hq = basis(x, y, cross(x, y)); if (m.tip) { const h = S.arm[2]; W = sub(W, rot(hq, [e * m.tip[0] * h, m.tip[1] * h / 0.16, m.tip[2] * h / 0.16])); } }
      else { // clear of the hips, also in a coat; and of the bag there
        const w = f.P[a.hand], o = w[0] * e - f.P[0][0] * e, past = M.past === k, lim = past ? S.clear * (S === SIZES.F ? 1.40 : 1.30) : m?.still ? S.clear * (M.wide ? 1.46 : 1.22) : S.clear * (1 - smooth(0.10, 0.26, abs(w[2] - f.P[0][2] - 0.02)) * 0.45); if (!/pocket|monk|behind|folded|akimbo/i.test(M.of[0][0]) && o < lim + 0.03) { const k2 = lim + 0.03 - o, push = k2 > 0.06 ? k2 - 0.03 : k2 * k2 / 0.12; W = [w[0] + e * push, w[1], w[2]]; el = sub(f.P[a.lo], mix3(from, w, 0.5)); if (past) el[0] += e * 0.05; hq = f.G[a.hand]; }
        // (what hangs from a hand hangs straight down, its long side the way he looks; it swings half as far as the arm)
        if (m?.still) { const t = atan2(w[2] - from[2], from[1] - w[1]) * 0.5, fd = unit([M.wide ? e * 0.15 : 0, -cos(t), sin(t)]); let nn = [-e, 0, 0]; nn = unit(sub(nn, fd.map(v => v * dot(nn, fd)))); if (!W) { W = w; el = sub(f.P[a.lo], mix3(from, w, 0.5)); } const x = fd.map(v => v * e), y = nn.map(v => -v); hq = basis(x, y, cross(x, y)); } }
      if (W) armTo(B, f, a, e, W, el, hq); follow(B, f, a, e, grip); } }

  const hung = hang(B, F, secs, carry, n, !!sit);
  return { X: rows(B, F), n, secs, far: carry, F, hung, seat: !!sit };
}
const { floor, asin } = Math;

// ---------------------------------------------------------------- done once: from the first moment of one way of moving to the first of another, while all of him turns round (degrees, to the left)
const HANGS = new Set([...J.skirt, ...J.back, J.tail, ...J.lock, J.L.bag, J.R.bag, J.scarf].flat()), LEGS = new Set([J.L, J.R].flatMap(a => [a.thigh, a.shin, a.foot, a.toes]));
function passage(B, name, get) {
  const { S, off } = B, M = MOVES[name], [A, Z] = M.way.map(get), n = max(12, Math.round(M.secs * 24)), yaw = (M.round || 0) * D, side = yaw < 0 ? -1 : 1, a0 = A.F[0], z0 = Z.F[0], q1 = turn(1, yaw), own = (f) => f.G.map((q, j) => (UP[j] < 0 ? q : qm(qi(f.G[UP[j]]), q))), qa = own(a0), qz = own(z0), rises = abs(a0.P[0][1] - z0.P[0][1]) > 0.15;
  // where his feet go: the one on the side he turns to opens the turn, the other comes round it, the first closes up
  const feet = [side, -side].map((e, i) => { const p0 = a0['to' + e], f0 = a0['foot' + e], p1 = rot(q1, z0['to' + e]), f1 = qm(q1, z0['foot' + e]), half = turn(1, yaw * 0.55), far = abs(yaw) > 60 * D, put = far && !i ? [[0.04, 0.34, p0, f0, rot(half, p0), qm(half, f0)], [0.60, 0.90, rot(half, p0), qm(half, f0), p1, f1]] : [[far ? 0.28 : 0.10 + 0.35 * i, far ? 0.66 : 0.52 + 0.38 * i, p0, f0, p1, f1]];
    return { e, at: (t) => { const s = put.filter(q => t >= q[0]).pop(); if (!s) return [p0, f0]; const u = min(1, (t - s[0]) / (s[1] - s[0])), k = smooth(0, 1, u), way = min(1, (len(sub(s[4], s[2])) + abs(s[3][1] - s[5][1])) * 8), up = u < 1 ? sin(PI * u) * way * S.hip / 0.85 : 0, p = mix3(s[2], s[4], k); p[1] += 0.052 * up; return [p, qm(mixq(s[3], s[5], k), turn(0, 26 * D * up * (1 - 0.35 * u)))]; } }; });
  const F = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), k = smooth(0.02, 0.98, t), first = smooth(0, 0.62, t), y = yaw * smooth(0.05, 0.90, t), lead = yaw ? side * sin(PI * smooth(0, 0.85, t)) * min(1, abs(yaw)) : 0, f = { G: [], P: [], t };
    for (let j = 0; j < COUNT; j++) { const p = UP[j]; if (HANGS.has(j)) { f.G[j] = a0.G[j]; f.P[j] = a0.P[j]; continue; } if (p < 0) { f.G[j] = qm(turn(1, y), mixq(qa[j], qz[j], k)); f.P[j] = mix3(a0.P[j], rot(q1, z0.P[j]), k); if (abs(yaw) > 0.3) f.P[j][1] -= 0.010 * sin(PI * t); continue; }
      f.G[j] = qm(f.G[p], mixq(qa[j], qz[j], j > J.head && !LEGS.has(j) ? first : k)); f.P[j] = add(f.P[p], rot(f.G[p], off[j])); if (j === J.chest) f.G[j] = qm(turn(1, lead * 7 * D), rises ? qm(f.G[j], turn(0, sin(PI * t) * 24 * D)) : f.G[j]); if (j === J.head) f.G[j] = qm(turn(1, lead * 20 * D), f.G[j]); }
    for (const { e, at } of feet) { [f['to' + e], f['foot' + e]] = at(t); stride(B, f, J[e > 0 ? 'L' : 'R'], e); } return f; });
  hang(B, F, M.secs, 0, n, A.seat && Z.seat, A.hung); F.forEach((f, i) => { const w = smooth(n - 11, n - 1, i); if (w) for (const j of HANGS) { f.G[j] = mixq(f.G[j], qm(q1, z0.G[j]), w); f.P[j] = mix3(f.P[j], rot(q1, z0.P[j]), w); } });
  return { X: rows(B, F), n, secs: M.secs, far: 0, F, hung: Z.hung };
}

// ---------------------------------------------------------------- on another's back: his chest on the other's back, his knees at the sides of the waist, his arms over the shoulders, his cheek beside the neck.
// All of it moment by moment from how the one below him moves, so he goes up and down with every step
function astride(B, name) {
  const { S, off, size } = B, { on: [by, move, u], left, asleep, sky } = MOVES[name], C = rig(by).work(move), A = SIZES[by], n = C.n, kid = size === 'K', G = GIRTH[by], w = (t, k, late) => k * sin((t * 2 - late) * 2 * PI);
  const F = C.F.map((c) => {
    const { q, P, Y, ...L } = sits(c, by, size, left, u), t = c.t, Q = c.G[2], f = { G: [...q], P: [...P], t }, put = (j, r) => { f.G[j] = r; f.P[j] = add(f.P[UP[j]], rot(f.G[UP[j]], off[j])); };
    // the head comes down beside the neck, and nods a little after each step
    const [n0, n1] = sky ? [24, -4] : [28, kid ? 14 : 22], [h0, h1, h2] = sky ? [14, 10, kid ? -44 : -34] : asleep ? [30, 30, 8] : [24, 16, -6]; put(3, qm(f.G[2], qm(turn(2, -left * n0 * D), turn(0, n1 * D)))); put(4, qm(f.G[2], qm(qm(turn(2, -left * h0 * D), turn(1, left * h1 * D)), turn(0, h2 * D + w(t, 1.6 * D, 0.18)))));
    for (const [k, e] of [['L', 1], ['R', -1]]) { const a = J[k], [hip, kn] = L[k];
      // the shins hang, and swing a little behind the steps
      f.P[a.thigh] = hip; const an = add(kn, rot(Y, unit([e * 0.06, -1, -0.22 + w(t, 0.045, 0.30)])), S.shin), hinge = unit(cross(sub(kn, hip), sub(an, kn))); leg(B, f, a, kn, an, qm(Y, qm(turn(1, e * 10 * D), turn(0, 34 * D))), (y) => basis(hinge, y, cross(hinge, y)));
      // his arms over the shoulders and down before the chest, one hand on the other
      put(a.sh, qm(f.G[2], turn(2, e * 7 * D))); f.P[a.up] = add(f.P[a.sh], rot(f.G[a.sh], off[a.up])); const over = kid ? [e * 0.086, A.sh[1] * u + 0.036, 0.085] : [e * 0.020 + (e > 0 ? 0.012 : 0), A.sh[1] * u - (e > 0 ? 0.105 : 0.125), G.front * u + (e > 0 ? 0.066 : 0.044)], W = add(c.P[2].map(v => v * u), rot(Q, over)), fd = unit(rot(Q, kid ? [-e * 0.12, -0.92, 0.36] : [-e * 0.72, -0.68, 0.06])); let nn = rot(Q, kid ? [0, -0.6, -0.8] : [0, -0.10, -1]); nn = unit(sub(nn, fd.map(v => v * dot(nn, fd)))); const x = fd.map(v => v * e), y = nn.map(v => -v);
      armTo(B, f, a, e, W, rot(Q, [e * 0.45, 1, 0.05]), basis(x, y, cross(x, y))); follow(B, f, a, e, kid ? [18, 28, 10] : [38, 46, 18]); }
    return f; });
  const secs = C.secs, far = C.far * u, hung = hang(B, F, secs, far, n, true);
  return { X: rows(B, F), n, secs, far, F, hung, seat: false };
}

// ---------------------------------------------------------------- what hangs: each link keeps going, is pulled down and back into its place, and may not go into a leg, the back or a shoulder
// (seat: a cloth lies on the seat. from: how it hung just before, for a movement that is done once. Every link meets every leg and shoulder a few
// thousand times for each movement, so this is written out in plain numbers)
function hang(B, F, secs, carry, n, seat, from = null) {
  const { S, C, P: P0, T: T0 } = B, k = S.hip / 0.85, SUB = 3, dt = secs / n / SUB, rounds = from ? 0 : carry ? 4 : 2, steps = (from ? n - 1 : n) * SUB, rel = (f, j) => qm(f.G[j], qi(T0[j]));
  // the body as capsules: [joint, from, to (in the shape it was built in), thickness]
  const caps = [], E = (a, b, r, on) => caps.push({ a, b, r, on }), low = (j) => P0[j]; for (const s of 'LR') { const a = J[s]; E([a.thigh, low(a.thigh)], [a.thigh, low(a.shin)], 0.064 * k, 'legs'); E([a.shin, low(a.shin)], [a.shin, low(a.foot)], 0.052 * k, 'legs'); E([J.neck, low(J.neck)], [a.sh, add(low(a.up), [0, -0.006, 0])], 0.044 * k, 'back'); } { const y = low(2); E([2, add(y, [0, -0.02, 0.012])], [2, add(y, [0, S.back[2] * 0.72, 0.006])], 0.092 * k, 'back'); E([3, add(low(3), [0, -0.03, 0])], [4, low(4)], 0.046 * k, 'back'); }
  const place = (f, j, p) => add(f.P[j], rot(rel(f, j), sub(p, P0[j])));
  const frames = F.map(f => ({ caps: caps.map(c => [place(f, c.a[0], c.a[1]), place(f, c.b[0], c.b[1])]), root: C.map(c => [place(f, c.root, c.at), rel(f, c.root)]) }));
  // where the capsules are at every step: [from, to - from, 1 / its length squared]
  const K = caps.length, CAP = new Float64Array(steps * K * 7); for (let i = 0, o = 0; i < steps; i++) { const f = frames[floor(i / SUB)], g = frames[(floor(i / SUB) + 1) % n], t = (i % SUB + 1) / SUB; for (let e = 0; e < K; e++, o += 7) { const a = mix3(f.caps[e][0], g.caps[e][0], t), d = sub(mix3(f.caps[e][1], g.caps[e][1], t), a); CAP.set(a, o); CAP.set(d, o + 3); CAP[o + 6] = 1 / dot(d, d); } }
  const state = C.map((c, ci) => {
    // who sits: his skirt lies along his thighs, and from the knees down it hangs beside the shins. (Before and behind, in the middle, it is stretched from one leg to the other)
    if (seat && c.out) { const q = [c.at]; c.rest.forEach((r, j) => q.push(add(q[j], r))); const l = smooth(-1, 1, c.at[0] / (0.045 * k)), kn = low(J.L.shin)[1];
      const low_ = -0.092 * k, high = 0.120 * k, leg = (f, a, p, u) => add(f.P[a.shin], rot(mixq(rel(f, a.thigh), rel(f, a.shin), u), sub(p, low(a.shin)))), at = (f, p) => { const t = smooth(S.hip + 0.03 * k, S.hip - 0.13 * k, p[1]), u = smooth(kn + 0.05 * k, kn - 0.07 * k, p[1]), on = [p[0], p[1], max(low_, min(high, p[2]))]; return mix3(place(f, 0, p), mix3(leg(f, J.R, on, u), leg(f, J.L, on, u), l), t); };
      F.forEach((f) => { const p = q.map(x => at(f, x)), e = at(f, add(q[1], c.rest[0], -0.2)); let g = rel(f, 0); f.flat ||= {}; c.ids.forEach((id, j) => { f.flat[id] = 0.45; g = qm(between(unit(rot(g, c.rest[j])), unit(sub(p[j + 1], j ? p[j] : e))), g); f.G[id] = g; f.P[id] = j ? p[j] : sub(p[1], rot(g, c.rest[0])); }); }); return { p: null, old: null }; }          // (the first link lies back from where it ends: that makes the crease of the lap)
    const m = c.ids.length, L = c.rest.map(len), R = Float64Array.from(c.rest.flat()), p = new Float64Array(m * 3 + 3), old = new Float64Array(m * 3 + 3), on = caps.map((_, e) => e).filter(e => c[caps[e].on]), near = on.length, wide = on.map(e => caps[e].r + c[caps[e].on]);
    const stiff = 1 - Math.pow(1 - c.stiff, dt * 60 / 3 * 0.5), keep = Math.pow(1 - c.drag, dt * 60 / 2), fall = 9.8 * dt * dt * c.fall * 0.9, wind = carry / n / SUB * (1 - keep) * c.air, sits = seat && c.legs, web = c.out && !seat ? on : [];             // (they walk on: seen from the body the air comes toward them)
    if (from) { p.set(from[ci].p); old.set(from[ci].old); } else { let [x, q] = frames[0].root[ci]; p.set(x); c.rest.forEach((r, j) => { x = add(x, rot(q, r)); p.set(x, j * 3 + 3); }); old.set(p); }
    for (let round = 0; round <= rounds; round++) for (let i = 0; i < steps; i++) {
      const f = floor(i / SUB), g = (f + 1) % n, t = (i % SUB + 1) / SUB, [ra, qa] = frames[f].root[ci], [rb, qb] = frames[g].root[ci], q0 = mixq(qa, qb, t); let [qx, qy, qz, qw] = q0; p[0] = ra[0] + (rb[0] - ra[0]) * t; p[1] = ra[1] + (rb[1] - ra[1]) * t; p[2] = ra[2] + (rb[2] - ra[2]) * t; let ox = 0, oz = 0, gx = 0, gz = 0; if (web.length) { const o = rot(q0, c.out), l = hypot(o[0], o[2]) || 1, g = rot(q0, c.go); ox = o[0] / l; oz = o[2] / l; const e = max(0.3, g[0] * ox + g[2] * oz); gx = g[0] / e; gz = g[2] / e; }          // (o: outward there; g: which way a leg takes it: ahead or back rather than aside)
      for (let j = 0; j < m; j++) {
        const a = j * 3, b = a + 3, l = L[j], hx = p[a], hy = p[a + 1], hz = p[a + 2], cx = p[b], cy = p[b + 1], cz = p[b + 2], rx = R[a], ry = R[a + 1], rz = R[a + 2];
        // where it would hang if it were stiff
        const tx = 2 * (qy * rz - qz * ry), ty = 2 * (qz * rx - qx * rz), tz = 2 * (qx * ry - qy * rx); let ax = rx + qw * tx + qy * tz - qz * ty, ay = ry + qw * ty + qz * tx - qx * tz, az = rz + qw * tz + qx * ty - qy * tx, d = 1 / (sqrt(ax * ax + ay * ay + az * az) || 1); ax *= d; ay *= d; az *= d;
        // it keeps going, falls, is pulled back, and stays as long as it is
        let x = cx + (cx - old[b]) * keep, y = cy + (cy - old[b + 1]) * keep - fall, z = cz + (cz - old[b + 2]) * keep - wind, ux, uy, uz; x += (hx + ax * l - x) * stiff; y += (hy + ay * l - y) * stiff; z += (hz + az * l - z) * stiff;
        ux = x - hx; uy = y - hy; uz = z - hz; d = l / (sqrt(ux * ux + uy * uy + uz * uz) || 1); x = hx + ux * d; y = hy + uy * d; z = hz + uz * d;
        for (let again = 0, met = true; again < 2 && met; again++) { met = false;          // (whoever met nothing the first time meets nothing the second)
          for (let e = 0; e < near; e++) { const o = (i * K + on[e]) * 7, X = x - CAP[o], Y = y - CAP[o + 1], Z = z - CAP[o + 2], dx = CAP[o + 3], dy = CAP[o + 4], dz = CAP[o + 5], r = wide[e]; let h = (X * dx + Y * dy + Z * dz) * CAP[o + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h; const ex = X - dx * h, ey = Y - dy * h, ez = Z - dz * h, w = ex * ex + ey * ey + ez * ez; if (w < r * r) { const out = r / (sqrt(w) || 1) - 1; x += ex * out; y += ey * out; z += ez * out; met = true; } }
          for (let e = 0; e < web.length; e++) { const o = (i * K + web[e]) * 7, dy = CAP[o + 4]; if (dy > -0.08 * k) continue; let h = (y - CAP[o + 1]) / dy; if (h < 0 || h > 1.12) continue; if (h > 1) h = 1; const X = CAP[o] + CAP[o + 3] * h, Z = CAP[o + 2] + CAP[o + 5] * h, need = X * ox + Z * oz + wide[e] - x * ox - z * oz; if (need > 0) { met = true; x += gx * need; z += gz * need; const side = ((X - x) * oz - (Z - z) * ox) * min(1, need / (0.06 * k)) * 0.5; x += oz * side; z -= ox * side; } }
          if (sits && z < -0.05 && y < SEAT + 0.012) { met = true; y = SEAT + 0.012; if (z < hz) z = hz + 0.02; }
          ux = x - hx; uy = y - hy; uz = z - hz; d = l / (sqrt(ux * ux + uy * uy + uz * uz) || 1); x = hx + ux * d; y = hy + uy * d; z = hz + uz * d;
        }
        old[b] = cx; old[b + 1] = cy; old[b + 2] = cz; p[b] = x; p[b + 1] = y; p[b + 2] = z;
        // the next link starts from how this one lies
        if (j < m - 1) { const q = qm(between([ax, ay, az], unit([x - hx, y - hy, z - hz])), [qx, qy, qz, qw]); qx = q[0]; qy = q[1]; qz = q[2]; qw = q[3]; }
      }
      if (round === rounds && i % SUB === SUB - 1) { const to = F[g]; let q = qb; c.ids.forEach((id, j) => { const a = [p[j * 3], p[j * 3 + 1], p[j * 3 + 2]], b = [p[j * 3 + 3], p[j * 3 + 4], p[j * 3 + 5]]; q = qm(between(unit(rot(q, c.rest[j])), unit(sub(b, a))), q); to.G[id] = q; to.P[id] = a; }); }
    }
    return { p, old };
  });
  if (!seat) span(F, C.filter(c => c.out), (f) => [...caps.filter(c => c.on === 'legs').map(c => [place(f, c.a[0], c.a[1]), place(f, c.b[0], c.b[1]), c.r + 0.024 * k, 6, 0.007 * k]), ...[J.L, J.R].map(a => [place(f, a.foot, low(a.foot)), place(f, a.foot, add(low(a.foot), [0, -0.030 * k, S.foot[0] + 0.012 * k])), 0.054 * k, 2, 0])], (f, c) => rel(f, c.root));
  return state;
}
// the skirt as one piece of cloth: where a leg would come out BETWEEN two of the chains round it, the cloth from the one to the other goes along with the leg
function span(F, W, legsOf, base) {
  const N = W.length, M = W[0].ids.length, Q = new Float64Array(N * (M + 1) * 3), X = new Float64Array(N), Z = new Float64Array(N), T = new Float64Array(N), Jn = new Int32Array(N);
  for (const f of F) {
    W.forEach((c, i) => { c.ids.forEach((id, j) => Q.set(f.P[id], (i * (M + 1) + j) * 3)); const e = c.ids[M - 1]; Q.set(add(f.P[e], rot(f.G[e], c.rest[M - 1])), (i * (M + 1) + M) * 3); });
    const legs = legsOf(f), [sx, , sz] = rot(base(f, W[0]), [1, 0, 0]); let moved = false, again = true;
    for (let round = 0; round < 3 && again; round++) { again = false; for (const [a, b, wide, m, slim] of legs) { if (m > 2 && a[1] - b[1] < 0.3 * len(sub(a, b))) continue; for (let s = 1; s <= m; s++) {
      const x = a[0] + (b[0] - a[0]) * s / m, y = a[1] + (b[1] - a[1]) * s / m, z = a[2] + (b[2] - a[2]) * s / m; let all = true;
      // the ring of cloth at this height
      for (let i = 0; i < N && all; i++) { const o = i * (M + 1) * 3; let j = 0; while (j < M && !(Q[o + j * 3 + 1] >= y && Q[o + j * 3 + 4] < y)) j++; if (j === M) { if (Q[o + 1] < y || y < Q[o + M * 3 + 1] - 0.06) { all = false; break; } j--; } const t = (Q[o + j * 3 + 1] - y) / (Q[o + j * 3 + 1] - Q[o + j * 3 + 4]); Jn[i] = o + j * 3; T[i] = t; X[i] = Q[o + j * 3] + (Q[o + j * 3 + 3] - Q[o + j * 3]) * t; Z[i] = Q[o + j * 3 + 2] + (Q[o + j * 3 + 5] - Q[o + j * 3 + 2]) * t; }
      if (!all) continue;
      for (let i = 0; i < N; i++) { const h = (i + 1) % N, dx = X[h] - X[i], dz = Z[h] - Z[i], l = sqrt(dx * dx + dz * dz); if (l < 1e-4) continue; const nx = dz / l, nz = -dx / l, side = nx * sx + nz * sz, r = wide - slim * side * side, out = (x - X[i]) * nx + (z - Z[i]) * nz + r; if (out <= 0) continue; const u = ((x + nx * r - X[i]) * dx + (z + nz * r - Z[i]) * dz) / (l * l); if (u < 0 || u > 1) continue;
        const w = out / ((1 - u) * (1 - u) + u * u); moved = again = true; for (const [e, v] of [[i, 1 - u], [h, u]]) { const t = T[e], g = w * v / ((1 - t) * (1 - t) + t * t), o = Jn[e]; if (o % ((M + 1) * 3)) { Q[o] += nx * g * (1 - t); Q[o + 2] += nz * g * (1 - t); } Q[o + 3] += nx * g * t; Q[o + 5] += nz * g * t; X[e] += nx * w * v; Z[e] += nz * w * v; } }
    } } }
    if (moved) W.forEach((c, i) => { let q = base(f, c); const at = (j) => { const o = (i * (M + 1) + j) * 3; return [Q[o], Q[o + 1], Q[o + 2]]; }; c.ids.forEach((id, j) => { const p = at(j); q = qm(between(unit(rot(q, c.rest[j])), unit(sub(at(j + 1), p))), q); f.G[id] = q; f.P[id] = p; }); });
  }
}

// ---------------------------------------------------------------- the rows of one size of body
export const rig = (size) => once('folk rig ' + size, () => {
  const B = bodyOf(size), have = {}, kept = {}; let room = 320, next = 0, X = new Uint16Array(WIDE * room * 4); const tex = new THREE.DataTexture(X, WIDE, room, THREE.RGBAFormat, THREE.HalfFloatType); tex.name = 'folk rig ' + size;
  const made = (name) => { if (!MOVES[name]) throw new Error('folk: no way of moving called ' + name); return kept[name] ||= MOVES[name].way ? passage(B, name, made) : MOVES[name].on ? astride(B, name) : work(B, name); };
  const lay = (m) => { if (next + m.n > room) { while (next + m.n > room) room *= 2; const Y = new Uint16Array(WIDE * room * 4); Y.set(X); X = Y; tex.dispose(); tex.image = { data: X, width: WIDE, height: room }; } for (let i = 0, o = next * WIDE * 4; i < m.X.length; i++) X[o + i] = THREE.DataUtils.toHalfFloat(m.X[i]); tex.needsUpdate = true; next += m.n; return next - m.n; };
  const move = (name) => have[name] ||= (() => { const m = made(name), o = { row: lay(m), n: m.n, secs: m.secs, far: m.far }, { way, round, back } = MOVES[name]; if (way) { o.round = (round || 0) * D; o.then = way[1]; } if (back) { lay(made(joined(...back))); o.back = true; } return o; })();
  return { size, S: B.S, P: B.P, T: B.T, ank: B.ank, tex, move, work: made, ball: (name, t) => { const { F, n } = made(name), g = MOVES[name].ball, u = (t - floor(t)) * n, i = floor(u) % n; return mix3(ballOf(F[i], g), ballOf(F[(i + 1) % n], g), u - floor(u)); }, at: (name, i = 0) => { const m = made(name), w = WIDE * 4; return m.X.subarray(i % m.n * w, (i % m.n + 1) * w); } };
});
