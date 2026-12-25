// Who the line is, and where the other one goes. Only data and sums, no Three.js.
//
// Red is she, blue is he. The line changes colour where they change places. The other line makes the same steps the other
// way round: where this one turns left, it turns right. Two lines that do so cross again and again, and what they leave
// on the ground, seen from above, is a braided cord.
import { P, MPB, START, posAt } from '../engine/path.js';

export const RED = 0xe62a2a, BLUE = 0x2f8fff;
export const LINE = { red: RED, blue: BLUE, first: 'red', swaps: [24, 40, 52, 60, 64, 68, 72, 98, 158] };      // at each of these beats it turns into the other
export const isRed = (b) => LINE.swaps.filter(s => s <= b).length % 2 === (LINE.first === 'red' ? 0 : 1);

// the way of this line from beat a to beat b: [{ beat, x, z }]
const way = (a, b) => { const p = posAt(a), q = posAt(b); return [{ beat: a, x: p.x, z: p.z }, ...P.filter(c => c.beat > a + 1e-6 && c.beat < b - 1e-6).map(c => ({ beat: c.beat, x: c.x, z: c.z })), { beat: b, x: q.x, z: q.z }]; };
// the same steps the other way round, from the place where both were at beat `at`
export const mirrored = (at, a, b) => { const o = posAt(at); return way(a, b).map(p => ({ beat: p.beat, x: o.x + p.z - o.z, z: o.z + p.x - o.x })); };
const beside = (s, a, b) => way(a, b).map(p => ({ beat: p.beat, x: p.x + s, z: p.z - s }));
const S = 2 * MPB;

// the times it is really there. ghost: until this beat it is only half there
const end = posAt(180), last = posAt(174), N = 4.2;                    // N: how far beside this one it goes there
export const LIVE = [
  // the crater's rim: beside him, out of reach, three years off; at 118 they meet, cross eight times, and it is gone before the ninth
  { from: 113.6, to: 135.35, ghost: [115, 118], gone: 136.6, pts: [...beside(S, 105, 116), ...mirrored(118, 116, 135.35).slice(1)] },
  // the city, years later: a step apart the whole way, like trains on two tracks. Just before the end it is the other one that turns
  { from: 161, to: 180, ghost: [160, 161.5], gone: 999, stop: 0.42, pts: [...beside(-N, 161, 174), { beat: 180 - N / MPB, x: last.x - N, z: end.z }, { beat: 180, x: end.x, z: end.z }] },
  // before the dusk: for five beats somebody is running right beside her. She turns, and there is only grass
  { from: 107, to: 111.6, ghost: [106.5, 110], gone: 113.2, k: 0.5, pts: beside(6.4, 107, 111.6) },
];
// and the two times there is only what it left: the same place, another time
export const TRAILS = { white: mirrored(61, 57.5, 74), crater: mirrored(75, 73.2, 87) };
// where the other line (or its trace) is, for keeping things off it: how far (x, z) is from any of it
const ALL = [...LIVE.map(l => l.pts), TRAILS.white, TRAILS.crater];
export function otherDist(x, z) { let d = 1e9; for (const L of ALL) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; d = Math.min(d, Math.hypot(Math.max(Math.min(a.x, b.x) - x, 0, x - Math.max(a.x, b.x)), Math.max(Math.min(a.z, b.z) - z, 0, z - Math.max(a.z, b.z)))); } return d; }
