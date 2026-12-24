// A minute and a quarter, one beat a second. Only numbers, no Three.js.
//    0  the footbridge at dusk: over his shoulder, the telephone. It waits for you (3.4): it rings, nobody answers, the lines of the diary go out one by one
//   10  the same bridge from afar: he is small, the line goes on alone
//   17  grey mist: he has found the place. He lifts his drawing (21, by your hand): one lake on the paper, two before him. The camera goes up, this once
//   38  the bowl in the rain, the tree straight ahead          53  the cave. He sits down and drinks (60.4, by your hand)
//   65  what he sees: painted by hand (shared/vision; VISION says how long)      66  awake in her room
//   72  out at the door: one lake. The line reaches out toward it and stops; the next one begins in the wood, uphill (mid2c)
import { posAt } from 'engine/path.js';
import { BRIDGE } from './bridge.js';
const { min, max, sin, cos, PI } = Math, clamp = (t) => min(1, max(0, t)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;
export const T = { bridge: 0, dial: 3.4, dead: 6.0, far: 10.4, lakes: 17, lift: 21, up: 25, tree: 38, mouth: 52.7, cave: 53.2, drink: 60.4, vision: 65.2, room: 66, town: 72, stop: 77.6, end: 79 };
// where the figures stand: written by places.js when it puts them there. { x, z, y, ry }
export const SPOT = {};
// so many metres to the left of a figure, up from its feet, and before it (life-size metres: times K)
export const K = 1.8, by = (s, [l, u, f], k = K) => [s.x + (cos(s.ry) * l + sin(s.ry) * f) * k, (s.y || 0) + u * k, s.z + (-sin(s.ry) * l + cos(s.ry) * f) * k];
const S = (p, t, f) => ({ p, t, f }), mixed = (A, B, k) => ({ p: A.p.map((v, i) => lerp(v, B.p[i], k)), t: A.t.map((v, i) => lerp(v, B.t[i], k)), f: lerp(A.f, B.f, k) });
const SHOTS = {
  near: (w) => BRIDGE.near(SPOT.bridge, w), far: (w) => BRIDGE.far(SPOT.bridge, w),
  // behind him, the paper in his hands low, then before his eyes; and up, over his head, till both lakes lie there
  paper: (w) => S(by(SPOT.lakes, [0.80, 1.80, -1.05]), by(SPOT.lakes, [-0.42, 1.36, 3.0]), w ? 44 : 62),
  both: (w) => S(by(SPOT.lakes, [1.0, 15, -13]), by(SPOT.lakes, [-1, -8, 40]), w ? 50 : 70),
};
// [from, over how many seconds, which]: cuts where 0; null: the camera of the way (level.js, VIEWS)
const CUT = [[-9, 0, 'near'], [T.far, 0, 'far'], [T.lakes, 0, 'paper'], [T.up, 11, 'both'], [T.tree, 0, null]];
export function pose(b, tall, o) {
  const w = !tall; let i = 0; while (i < CUT.length - 1 && b >= CUT[i + 1][0]) i++; const [from, over, id] = CUT[i]; if (!id) return o;
  let A = SHOTS[id](w, b); const k = over ? quint((b - from) / over) : 1; if (k < 1) A = mixed(SHOTS[CUT[i - 1][2]](w, b), A, k); o.p = A.p; o.t = A.t; o.fov = A.f; if (id === 'both' || id === 'paper') o.far = 3000; return o;
}

