// Forty-seven seconds, one beat a second. Only numbers, no Three.js.
//    0  her hands at the round stand; it waits for you: tap, and the threads cross      5–8  twice more, by itself
//    9  the cord runs out over the mats and is the line                                13  the mats are a path in the woods
//   14  red maples and a fall between them; the camera does not move for twelve seconds. Three heads go by along the lower edge
//   27  beside them: what grandmother carries: two small flasks, tied with red cord
//   33  up on the rim, the green bowl and its tree                                    39  and back, the way they came: one lake
import { posAt } from 'engine/path.js';
const { min, max } = Math, clamp = (t) => min(1, max(0, t)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;
export const T = { ask: 5, go: 8.6, wood: 13.2, near: 27, rim: 32.6, back: 39, end: 47 };
// ---- the room: the cord's end, 2.4 m to the right of her, lies where the line begins. Everything in there K times as big as life
export const K = 15, ROOM = { x: -2.4 * K, z: -0.10 * K }, room = (x, y, z) => [ROOM.x + x * K, y * K, ROOM.z + z * K];
// ---- the woods: u into the picture (+x), v to its right (+z, the way they go), from where the path is in the middle of the still
const MID = posAt(20.5); export const WOOD = { x: MID.x, z: MID.z }, wood = (u, y, v) => [WOOD.x + u, y, WOOD.z + v];
// ---- the rim: along the way (f) and to its left (l), from the place where the line stops
const END = posAt(42.5), S2 = Math.SQRT1_2; export const RIM = { x: END.x, z: END.z }, rim = (f, y, l) => [END.x + S2 * (f + l), y, END.z + S2 * (f - l)];

const mixed = (A, B, k) => ({ p: A.p.map((v, i) => lerp(v, B.p[i], k)), t: A.t.map((v, i) => lerp(v, B.t[i], k)), f: lerp(A.f, B.f, k) }), S = (p, t, f) => ({ p, t, f });
const SHOTS = {
  hands: (w) => w ? S(room(0.50, 0.66, 1.42), room(-0.20, 0.27, 0.12), 34) : S(room(0.42, 0.86, 1.72), room(-0.17, 0.30, 0.10), 50),
  floor: (w, b) => { const q = posAt(max(b, 8.6)); return S([q.x - 7.5, 3.4, q.z + 7.2], [q.x + 1.5, 0.2, q.z], w ? 40 : 58); },
  still: (w) => S(wood(-34, 7.0, 0), wood(40, w ? 11.0 : 12.5, 0), w ? 24 : 40),
  flasks: (w, b) => { const q = posAt(b); return S([q.x - 7.0, 2.7, q.z + 8.2], [q.x + 2.0, 2.0, q.z + 0.4], w ? 34 : 50); },
  bowl: (w, b) => { const q = posAt(min(b, 41)); return S([q.x - 9, 7.4, q.z - 12], [q.x + 6, 1.2, q.z + 14], w ? 50 : 66); },
  lake: (w) => S(rim(-5.5, 5.4, -7.5), rim(1.6, 2.4, 14), w ? 46 : 64),
};
// [from, over how many seconds, which]. A scene has one camera; it stands before anything begins to move
const CUT = [[0, 0, 'hands'], [8.4, 3.2, 'floor'], [T.wood - 0.7, 0, 'still'], [T.near, 0, 'flasks'], [T.rim, 0, 'bowl'], [37.6, 3.6, 'lake']];
export function pose(b, tall, o) {
  const w = !tall; let i = 0; while (i < CUT.length - 1 && b >= CUT[i + 1][0]) i++; let A = SHOTS[CUT[i][2]](w, b); const [at, over] = CUT[i], k = over ? quint((b - at) / over) : 1; if (k < 1) A = mixed(SHOTS[CUT[i - 1][2]](w, b), A, k); o.p = A.p; o.t = A.t; o.fov = A.f; return o;
}
