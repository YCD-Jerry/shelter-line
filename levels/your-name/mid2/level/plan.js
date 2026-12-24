// A minute, one beat a second. Only numbers, no Three.js. The way runs straight toward +z, up on the rim in corners.
//    0  down out of the sky into the red maples, a fall between them; from 2.4 on the camera stands still
//   10  between old cedars, close to the ground; they go by far off, small
//   20  cords side by side, they run into the light and the line on one of them; 29 where they come from: her hands
//   32  a leaf over dark water. It waits for you (37): it touches the water, two rings, they reach the line, the line goes on
//   41  the rim: the green bowl and its tree                                   48  and back, the way they came: one lake
//   55  he wakes in his own bed, and there is a tear (57)
import { posAt } from 'engine/path.js';
const { min, max } = Math, clamp = (t) => min(1, max(0, t)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;
export const T = { cedar: 10.3, cords: 20.5, hands: 29.2, leaf: 32.4, ask: 37, rim: 41, back: 48, end: 55, wake: 55, tear: 57 };
// ---- the woods: u into the picture (+x), v to its right (+z, the way they go), from where the path is in the middle of the still
const at = (b) => { const p = posAt(b); return { x: p.x, z: p.z }; }, off = (O) => (u, y, v) => [O.x + u, y, O.z + v];
export const WOOD = at(5.2), wood = off(WOOD), CEDAR = at(15.4), cedar = off(CEDAR);
// ---- the room where she braids, K times as big as life, turned so that the end of her cord lies along the way and the line runs up it to her
export const K = 15, ROOM = { x: at(30).x - 0.10 * K, z: at(30.6).z + 1.0 * K }, room = (x, y, z) => [ROOM.x + z * K, y * K, ROOM.z - x * K];
// ---- the water: the leaf comes down so far from the way, on its right hand
export const POOL = { ...at(38.6), leaf: 4.2 };
// ---- the rim: along the way (f) and to its left (l), from the place where the line stops
const END = at(50.5), S2 = Math.SQRT1_2; export const RIM = END, rim = (f, y, l) => [END.x + S2 * (f + l), y, END.z + S2 * (f - l)];

// ---- his bed, far off from everything else: x to his left as we look at him, z toward the window behind him. k: how large he is
export const BED = { x: END.x - 420, z: END.z, k: 1.9, hip: -0.62, chin: [0.02, 1.9, -0.1] }, bed = (x, y, z) => [BED.x + x, y, BED.z + z];
const mixed = (A, B, k) => ({ p: A.p.map((v, i) => lerp(v, B.p[i], k)), t: A.t.map((v, i) => lerp(v, B.t[i], k)), f: lerp(A.f, B.f, k) }), S = (p, t, f) => ({ p, t, f });
const SHOTS = {
  still: (w) => S(wood(-34, 7.0, 0), wood(40, w ? 11.0 : 11.6, w ? 0 : -5), w ? 24 : 31),
  sky: (w) => S(wood(-34, 12.0, 0), wood(40, 48, w ? 0 : -3), w ? 24 : 40),
  cedars: (w, b) => { const k = (b - T.cedar) * 0.035; return S(cedar(-28 + k, 0.9, -1 + k), cedar(2, w ? 11.4 : 13.5, w ? 1.5 : -1), w ? 54 : 74); },
  cords: (w, b) => { const z = at(b).z, z0 = at(T.cords).z, q = z0 + (z - z0) * 0.86; return S([ROAD.x - 1.2, 3.1, q - 4.6], [ROAD.x + (w ? 5.4 : 2.4), -4.1, q + 6.2], w ? 46 : 62); },
  hands: (w) => w ? S(room(0.30, 0.78, 1.50), room(-0.17, 0.47, 0.05), 34) : S(room(0.42, 0.86, 1.72), room(-0.17, 0.40, 0.10), 50),
  leaf: (w) => { const c = POOL.x - (w ? 4.9 : 2.8); return S([c, 13, POOL.z - 0.9], [c, 0, POOL.z + 0.2], w ? 40 : 62); },
  bowl: (w, b) => { const k = (b - T.rim) * 0.5; return w ? S(rim(-32 + k, 13, 20), rim(0 + k * 0.4, -7, -46), 50) : S(rim(-38 + k, 19, 20), rim(-2 + k * 0.4, -8, -40), 70); },
  bed: (w, b) => { const k = 0.02 * (b - T.wake); return w ? S(bed(-0.55, 2.16, -3.6 + k), bed(0.36, 2.12, 0.3), 17) : S(bed(-0.3, 2.25, -4.0 + k), bed(0.0, 2.26, 0.3), 22); },
  lake: (w) => S(rim(0, 9.5, 5), w ? rim(-34, -44, 335) : rim(-58, -14, 335), w ? 34 : 50),
};
const ROAD = at(25);
// [from, over how many seconds, which]. A scene has one camera; it stands before anything begins to move
const CUT = [[0, 0, 'sky'], [0.01, 2.6, 'still'], [T.cedar, 0, 'cedars'], [T.cords, 0, 'cords'], [T.hands, 0, 'hands'], [T.leaf, 0, 'leaf'], [T.rim, 0, 'bowl'], [T.back, 0, 'lake'], [T.wake, 0, 'bed']];
export function pose(b, tall, o) {
  const w = !tall; let i = 0; while (i < CUT.length - 1 && b >= CUT[i + 1][0]) i++; let A = SHOTS[CUT[i][2]](w, b); const [from, over] = CUT[i], k = over ? quint((b - from) / over) : 1; if (k < 1) A = mixed(SHOTS[CUT[i - 1][2]](w, b), A, k); o.p = A.p; o.t = A.t; o.fov = A.f; if (b >= T.rim && b < T.wake) o.far = 3200; return o;
}
