// Twilight, second by second (one beat is one second). Only numbers, no Three.js.
//    0  she runs up through the evening wood, the light in stripes across her: the line is blue, for he is in her
//    8  the rim, gold: she looks for him, one lake behind her        13  he looks for her, two lakes behind him: his line is red
//   18  the whole bowl, and both of them running     22  they run past each other, stop, and turn round (28.2): nobody there
//   31  a cloud before the sun, gold turns to violet      33  the lines have their own colours again, and there the other one is
//   36.5  two shadows face to face; 41 the picture goes up to the comet and the thin moon
//   46.5  hands: he writes, three strokes, each by a tap      53  she takes the pen      54.5  a tap, and nothing answers: it is dark
//   55  the pen on the stones       57  he stands there alone: chapter 3 begins with this picture
// The way drawn in chart.json is his. Hers is the same steps the other way round, from the place where they pass (level.js others).
// The first time one sees it from his side, afterwards from hers: engine/side.js
import { posAt } from 'engine/path.js';
import { SIDE } from 'engine/side.js';
const { min, max } = Math, S2 = Math.SQRT1_2, clamp = (t) => min(1, max(0, t)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;
export const T = { rim: 8, him: 13, bowl: 18, pass: 22.2, stop: 27, turn: 28.2, cloud: 30.5, swap: 33, come: 34, near: 36.6, two: 36.8, up: 41, hands: 46.5, ask: [48.5, 50, 51.5], hers: 53, dark: 54.5, pen: 55.3, last: 57.2, end: 60 };
export const K = 1.8;                                                        // people are this much bigger than life (places/size.js)
// ---- the rim: f metres along it, l to the left (out over the clouds; right is the bowl), from where he stops
const at = (b) => { const p = posAt(b); return { x: p.x, z: p.z }; }; export const O = at(T.stop);
export const rim = (f, y, l) => [O.x + S2 * (f + l), y, O.z + S2 * (f - l)], back = (x, z) => [S2 * (x - O.x + z - O.z), S2 * (x - O.x - z + O.z)];
// how far each of them is: the way without its corners
const mean = (b) => { let s = 0; for (let i = -4; i <= 4; i++) { const p = at(min(T.stop, b + i * 0.14)); s += back(p.x, p.z)[0]; } return s / 9; };
export const APART = 9, him = (b) => mean(b), her = (b) => b < T.stop + 1 ? -APART - mean(b) : lerp(-APART, -1.9, (b - T.come) <= 0 ? 0 : clamp((b - T.come) / (T.near - T.come)));
export const LANE = { him: 1.5, her: -3.2 };                                   // which side of the way each of them runs on
export const herLane = (b) => lerp(LANE.her, LANE.him, quint((b - T.come) / (T.near - T.come)));
// her way, corner by corner: his, turned about the place where they pass; then the few steps to him
const turned = (p) => { const [f, l] = back(p.x, p.z), [x, , z] = rim(-APART - f, 0, -2.2 - l); return { beat: p.beat, x, z }; };
export const hers = ({ P }) => { const L = [8.0, 8.3, 9.1, 18.6, 19.0, 19.4].map(b => ({ beat: b, ...at(b) })).concat(P.filter(p => p.beat > 19.5 && p.beat < T.stop - 0.01), [{ beat: T.stop, ...at(T.stop) }]); return L.map(turned); };
export const steps = () => { const n = 6, L = []; let [x, , z] = rim(-APART, 0, -2.2); const [ex, , ez] = rim(-2.4, 0, 0.4), dx = ex - x, dz = ez - z; L.push({ beat: T.swap, x, z }, { beat: T.come, x, z }); for (let i = 1; i <= n; i++) { if (i % 2) x += dx / (n / 2); else z += dz / (n / 2); L.push({ beat: T.come + (T.near - T.come) * i / n, x, z }); } return L; };

// ---- cameras: from where, at what, how wide; w a wide screen
const S = (p, t, f) => ({ p, t, f }), wood = (b, u, y, v) => { const p = { x: 0, z: 0 }; for (let i = -4; i <= 4; i++) { const q = at(min(T.rim, b + i * 0.25)); p.x += q.x / 9; p.z += q.z / 9; } return [p.x + S2 * (u + v), y, p.z + S2 * (u - v)]; };
const F1 = him(12), H1 = her(12), MID = -0.95, SH = {
  wood: (w, b) => { const k = quint((3.2 - b) / 2.6); return S(wood(b, 3.5, 2.6 + 0.5 * k, -8.5), wood(b, 0.8, 2.3 - 1.7 * k, 2), w ? 40 : 58); },      // (first a little lower: the name of the act stands in the lower middle)
  sheNear: (w, b) => S(rim(H1 - 2.7 + (b - 8) * 0.05, 3.0, -7.6), rim(H1 - (w ? 1.3 : 0.2), 2.75, -3.2), w ? 34 : 44),
  she: (w, b) => S(rim(H1 - (w ? 3 : -0.3) - (b - 10) * 0.06, 6.4, -15), rim(H1 - (w ? 2.8 : 1.4), w ? 4.3 : 3.6, -3.2), w ? 40 : 66),
  he: (w, b) => S(rim(F1 + (w ? 3 : 1.4) + (b - 13) * 0.06, 6.4, -11.5), rim(F1 + (w ? 2.8 : 2.7), w ? 4.1 : 3.4, 1.5), w ? 40 : 72),
  bowl: (w, b) => w ? S(rim(-26 + (b - 18) * 1.2, 24, 34), rim(-2 + (b - 18) * 0.5, -12, -60), 52) : S(rim(-42 + (b - 18) * 1.6, 30, 30), rim(4 + (b - 18), -10, -40), 72),
  pass: (w) => S(rim(-4.5, 6.6, w ? -19 : -25), rim(-4.5, 3.6, 0), w ? 50 : 64),
  hisBack: (w, b) => S(rim(4.2 - (b - 28) * 0.05, 3.7, w ? 0.1 : 0.7), rim(-9, 2.4, w ? 0.2 : 0.8), w ? 38 : 54),
  herBack: (w, b) => S(rim((w ? -13.2 : -14.5) + (b - 28) * 0.05, 3.5, w ? -1.8 : -3.9), rim(0, 2.6, w ? -1.4 : -0.6), w ? 38 : 54),
  two: (w) => S(rim(MID, 4.0, w ? -9.6 : -12), rim(MID, 3.2, 1.5), w ? 34 : 46),
  sky: (w) => S(rim(MID, 4.0, w ? -9.6 : -12), rim(MID, 13.5, 1.5), w ? 38 : 54),
  hands: (w) => S(rim(MID - (w ? 0.9 : 0.5), 2.75, w ? -2.6 : -4.4), rim(MID - (w ? 0 : 0.1), w ? 2.02 : 2.2, 1.5), w ? 32 : 42),
  handsHers: (w) => S(rim(MID + (w ? 0.9 : 0.5), 2.75, w ? -2.6 : -4.4), rim(MID, w ? 2.02 : 2.2, 1.5), w ? 32 : 42),
  pen: (w) => S(rim(-2.5, 1.0, 3.3), rim(-0.75, 0.12, 2.0), w ? 34 : 46),
  last: (w) => w ? S(rim(-33, 2.7, -1), rim(-23.2, 3.45, 0.84), 46) : S(rim(-34, 3.5, -3.8), rim(-24.8, 4.26, -0.1), 64),       // (as chapter 3 opens)
};
// [from, over how many seconds, whose]
const CUT = () => { const mine = SIDE.now === 'hers' ? ['herBack', 'handsHers'] : ['hisBack', 'hands']; return [[0, 0, 'wood'], [T.rim, 0, 'sheNear'], [10.4, 0, 'she'], [T.him, 0, 'he'], [T.bowl, 0, 'bowl'], [T.pass, 0, 'pass'], [T.turn, 0, mine[0]], [T.two, 0, 'two'], [T.up, 4.6, 'sky'], [T.hands, 0, mine[1]], [T.pen - 0.1, 0, 'pen'], [T.last, 0, 'last']]; };
export function pose(b, tall, o) {
  const w = !tall, C = CUT(); let i = 0; while (i < C.length - 1 && b >= C[i + 1][0]) i++; let A = SH[C[i][2]](w, b); const [from, over] = C[i], k = over ? quint((b - from) / over) : 1;
  if (k < 1) { const B = SH[C[i - 1][2]](w, b); A = S(B.p.map((v, j) => lerp(v, A.p[j], k)), B.t.map((v, j) => lerp(v, A.t[j], k)), lerp(B.f, A.f, k)); }
  o.p = A.p; o.t = A.t; o.fov = A.f; if (b >= T.rim) o.far = 3200; return o;
}
