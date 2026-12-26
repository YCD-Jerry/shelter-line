// A whole day over the yard of Shinjuku while the line goes by, from the hour before sunrise to late at night. The camera stands
// still, and everything else runs: the sun and the shade of the houses, the clouds, the trains, the lights at the crossing; toward
// evening one window after the other goes on, then the screens, then the lamps.
//
// In a chapter's level/places.js:
//   place('day', T.DAY, dayKeys(from, to), (W) => shinjukuDay(W, T.DAY, T.NEXT + 2, { from, to }), { early: 1 })
// and in its level/level.js:
//   LEVEL.still = [{ from, to, ease: 3, ...DAYVIEW }]
//   from, to   the beats at which the day begins and ends: k goes evenly from 0 to 1 between them. Give both calls the same
//   pace       (k) => k, to let it hurry or linger: dayKeys(from, to, { pace }), shinjukuDay(…, { pace }). It must only ever rise
//   day(k)     what the hour is at k: { N, O, U, L, G } (cityskin.js, skyline.js: shops, rooms, far towers, street lamps, screens and signs)
//
// The sun does not wander: a day goes by in a few seconds, and shadows of towers racing over the road read as flicker (Jerry, 80 % of
// chapter 2). It stands high on the left, behind us (HIGH); only its colour and its strength go through the hours.
import { shinjuku } from './shinjuku.js';
import { light } from './lights.js';
import { lapse } from './lapse.js';
import { held } from 'models/core.js';

const S2 = Math.SQRT1_2, RAD = Math.PI / 180, clamp = (x) => Math.max(0, Math.min(1, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// the way to the sun: az degrees to the right of straight ahead, el over the horizon
// It does not go round while the day runs by: the shade of a tower would cross the whole road in half a second, and the road would flash.
// Only its colour and its strength change, and the sky's own sun (film.sunE)
const HIGH = [178, 52];
const sun = (az, el, colour, k, line) => { const c = Math.cos(el * RAD) * 40, a = Math.cos(az * RAD) * c, r = Math.sin(az * RAD) * c; return { colour, k, line, x: (a - r) * S2, z: (a + r) * S2, y: Math.sin(el * RAD) * 40 }; };
const [NOON, FINE] = light.crossing, [MAGIC, MFINE] = light.magic, [NIGHT, NFINE] = light.cityNight, [DAWN] = light.cityDawn;
const BASE = { ...NOON, film: { ...NOON.film, star: 0, disc: 1, sunE: 0.4, squeeze: 1.2 } }, SIDE = { ...FINE, rim: [1, 0.86, 0.66], rimK: 0.9, shade: [0.80, 0.86, 1.14], shadeK: 0.95, lift: 0.18 }, LOW = { ...MFINE, rim: [1, 0.72, 0.46], rimK: 1.2, shade: [0.78, 0.80, 1.16], shadeK: 0.95, lift: 0.18 };
const hour = (L, o, f) => ({ ...L, ...o, film: { ...L.film, ...f } });
// [k, light, finish]
const HOURS = [
  [0.00, hour(DAWN, { con: 1.12, sun: sun(...HIGH, 0x90a8e8, 1.3, 2.6), sky: 0x7088c4, ground: 0x4a5068, hemi: 0.72, air: 0x6c7ba6, top: 0x243c70, exposure: 1.06, bloom: 0.6, fog: [130, 760] }, { zen: 0x142a56, mid: 0x3c5c92, hor: 0xd49a94, lit: 0xb890a8, sh: 0x33466e, sunC: 0xff9a70, sunE: -0.02, star: 0.45, disc: 0, cum: 0.7, heapAt: 0.325, heapWide: 2, high: 0.3 }), LOW],
  [0.10, hour(BASE, { con: 1.14, sun: sun(...HIGH, 0xffa874, 4.2, 3.2), sky: 0x8aa0dc, ground: 0x7c6c78, hemi: 0.72, air: 0xe0b0a0, top: 0x5a7cc0, exposure: 1.04, bloom: 0.55 }, { zen: 0x2c5098, mid: 0x7ea0cc, hor: 0xffc49a, lit: 0xffc8a4, litK: 1.1, sh: 0x6c74a8, sunC: 0xffb070, sunE: 0.09, squeeze: 1.6, cum: 0.8 }), LOW],
  [0.22, hour(BASE, { sun: sun(...HIGH, 0xffe2b8, 5.8, 4.4), sky: 0x9ab8ec, hemi: 0.80, air: 0xc4daee }, { zen: 0x1f5cb8, mid: 0x5c9ede, hor: 0xd6e6f0, sunC: 0xffe6b8, sunE: 0.36, disc: 0 }), SIDE],
  [0.40, hour(BASE, { sun: sun(...HIGH, 0xfff2da, 5.8, 4.4), hemi: 0.90 }, { sunE: 0.78, disc: 0 }), FINE],
  [0.58, hour(BASE, { sun: sun(...HIGH, 0xffe4b8, 6.0, 4.4), hemi: 0.84, air: 0xc0d6ec }, { zen: 0x1c56b4, mid: 0x5898dc, hor: 0xcfe0ee, sunC: 0xffe8bc, sunE: 0.44, disc: 0 }), FINE],
  [0.70, hour(BASE, { con: 1.16, sun: sun(...HIGH, 0xffc078, 5.6, 4), sky: 0x9aa8e0, ground: 0x90788a, hemi: 0.78, air: 0xf0cca8, top: 0x5a86cc, bloom: 0.5 }, { zen: 0x2a5cac, mid: 0x7ca4d0, hor: 0xffdcae, lit: 0xffe2bc, sh: 0x7c86b4, sunC: 0xffc880, sunE: 0.20, squeeze: 1.4, disc: 0 }), LOW],
  [0.79, hour(MAGIC, { sun: sun(...HIGH, 0xff8a50, 4.2, 3.4), hemi: 0.80 }, { sunE: 0.06, disc: 1, star: 0.05, sunC: 0xff9a5c }), LOW],
  [0.87, hour(MAGIC, { sun: sun(...HIGH, 0xc07cb0, 1.0, 3), sky: 0x7c80cc, ground: 0x5c5478, hemi: 0.78, air: 0x9a7ca4, top: 0x34408c, exposure: 1.08, bloom: 0.75, fog: [120, 700] }, { zen: 0x1c2c6c, mid: 0x5a5c9c, hor: 0xe08a8c, lit: 0xb87aa4, litK: 1, sh: 0x443f78, sunE: -0.06, disc: 0, star: 0.25 }), LOW],
  [0.93, hour(NIGHT, { sun: sun(...HIGH, 0x8a90d8, 0.15, 3), hemi: 0.62, fog: [100, 560] }, { zen: 0x101c44, mid: 0x2c3a68, hor: 0x765c88, star: 0.6, cum: 0.7, heapAt: 0.325, heapWide: 2, lit: 0x5c5c8c, sh: 0x222a50 }), NFINE],
  [0.94, hour(NIGHT, { sun: sun(...HIGH, 0x9ab0ea, 0.15, 3), hemi: 0.62, fog: [100, 560] }, { zen: 0x0f1a40, mid: 0x283664, hor: 0x6c5884, star: 0.6, cum: 0.7, heapAt: 0.325, heapWide: 2, lit: 0x585a8a, sh: 0x20284c }), NFINE],
  [1.00, hour(NIGHT, { sun: sun(...HIGH, 0x9ab0ea, 1.9, 3), fog: [90, 520] }, { zen: 0x0c1636, mid: 0x20345a, hor: 0x5a5a80, star: 0.7, cum: 0.65, heapAt: 0.325, heapWide: 2, lit: 0x4c5c82, sh: 0x1a2546 }), NFINE],
];
const EVEN = (k) => k;
// how far between its first beat and its last the day has come to the hour k
const back = (pace, k) => { if (pace === EVEN) return k; let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (pace(m) < k) a = m; else b = m; } return (a + b) / 2; };
export const dayKeys = (from, to, { pace = EVEN } = {}) => lapse(from, to, HOURS.map(([k, L, F]) => [k <= 0 ? 0 : k >= 1 ? 1 : back(pace, k), L, F]), { soft: 0.07 }).keys;      // (no hour halts, no hour jumps)

const line = (k, P) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] <= k) i++; const [a, u] = P[i], [b, v] = P[i + 1]; return u + (v - u) * clamp((k - a) / (b - a)); };
export const day = (k) => ({
  N: line(k, [[0, 0.75], [0.12, 0.15], [0.2, 0], [0.70, 0], [0.86, 0.85], [1, 1]]),                                                     // shops, trains
  O: line(k, [[0, 0.13], [0.09, 0.22], [0.18, 0.06], [0.62, 0.05], [0.74, 0.22], [0.86, 0.60], [1, 0.68]]),                            // rooms, one after the other
  U: line(k, [[0, 0.25], [0.10, 0.30], [0.18, 0.05], [0.62, 0.05], [0.74, 0.3], [0.88, 1], [1, 1]]),                                 // the far city
  L: line(k, [[0, 0.9], [0.08, 0.7], [0.11, 0], [0.80, 0], [0.84, 0.9], [1, 1]]),                                                    // street lamps
  G: line(k, [[0, 0.30], [0.1, 0.25], [0.2, 0.28], [0.72, 0.30], [0.84, 0.95], [1, 1]]),                                             // signs and boards
});

// Where the camera stands: over the kerb, the street on its left, the whole width of the yard on its right. [left, up, into the picture], from where the line's middle is
export const DAYVIEW = { wide: { p: [-7, 19, -26], t: [-19, 9, 50], fov: 54 }, tall: { p: [0, 20, -28], t: [-7, 8, 50], fov: 66 } };

export function* shinjukuDay(W, B0, B1, { from = B0, to = B1, pace = EVEN, gate = null, seed = 21, clouds = 2800 } = {}) {
  const H = held({ N: { value: 0 }, O: { value: 0 }, U: { value: 0 }, L: { value: 0 }, G: { value: 0 }, k: { value: 0 } }), at = (b) => pace(clamp((b - from) / (to - from))); W.each((b) => { const k = at(b), q = day(k); H.k.value = k; for (const i in q) H[i].value = q[i]; });
  W.rush((b) => clouds * at(b));
  const F = yield* shinjuku(W, B0, B1, { time: 'run', seed, ...(gate === null ? {} : { gate }), hour: { ...H, when: (k) => from + (to - from) * back(pace, k), trains: [[0, 1, 0x7fc342, 60, 60, 4], [1, -1, 0x7fc342, 150, 64, 4], [2, 1, 0x2f9ad0, 420, 52, 6], [3, -1, 0xf5cf3a, 20, 58, 4], [4, 1, 0xf5cf3a, 300, 66, 4], [5, -1, 0xf0862e, 380, 74, 6], [6, 1, 0xf0862e, 130, 70, 4]] } });
  return { ...F, day: at };
}
