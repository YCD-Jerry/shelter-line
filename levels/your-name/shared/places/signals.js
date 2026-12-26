// The crossing behind the police station, on the west side of Shinjuku, where all the lights hang on one round beam (roundbeam.js). The line walks through it: along the pavement of the near
// corner, over the zebra of the arm on the left, on under the beam through the middle, and out over the far zebra; the lamps draw near, pass overhead, and stand in a circle all round.
// Everything stands where it stands. For whoever has never seen a city like it. Deep night, sunrise and a clear morning pass over it on the way: the rain of the night still lies on the
// road in puddles, and the sun stands at the end of the avenue, between two towers, so that the whole of it glitters.
//
// After the real one, 1.9 times life size like all that is near the line: the plots, their kerbs and the houses are the government's survey (real/west-ground.js, real/west.js), the beam, the
// paint on the road and the trees were measured on its photograph from the air; the nearest towers are drawn by hand. The pavements lie at height 0, the road a kerb lower, and where one
// walks over it the road rises to them, as at a level zebra.
//
//   place('city', T.CITY, ringKeys(T.CITY + 1, 47.5), (W) => signals(W, T.CITY, T.BACK + 2))
//   Hours go by in seconds here (Jerry, 26 Dec): the lights change every beat or two, and cars stream past the line on both sides without end (rushhour.js). Nothing that is tapped changes a
//   light, and what the lamps throw on the road never changes but with the hour
//     apart   [[u, s, metres], ...]: where no passer-by comes, round whoever the chapter puts there
//     hour    { N, O, U, L, G }: { value } each, how far the shops, the rooms, the far towers, the street lamps and the signs burn (day.js).
//             Left out, it is read off the sky, so that the keys of the light are enough. So is the rain: the road is wet at night and dries, but for the puddles
//   Gives back { at(u, s), RY, put(o, u, s, y, ry), home, beam, hours }      u: metres along the street from the line's middle at b0, s to its right; ry 0 looks along u
//   ringDay(from, to)    deep night to a clear morning, running on evenly (lapse.js): { keys, wind, k }; ringKeys(from, to): its keys alone; RINGLIGHT: { night, dawn, rise, day } one by one
import { lapse } from './lapse.js';
import * as THREE from 'three';
import { Kit, craft, mesh, held, once, METAL, GLAZE, PAINT } from 'models/core.js';
import { skyUniforms } from '../engine/skies.js';
import { focusAt, poseAt } from '../engine/camera.js';
import { groundMat } from '../engine/ground.js';
import { rng, posAt, K, PI, TAU, lerp, smooth, clamp } from './land.js';
import { arrow, manholes } from './tokyoparts.js';
import { crowd } from './folk.js';
import { way } from './way.js';
import { Skin, skinMat, shaded, sunRun, PANEL, PLAIN, OFFICE } from './cityskin.js';
import { highrise } from './highrise.js';
import { real } from './realcity.js';
import west from './real/west.js';
import side_ from './real/west-side.js';
import { land, isles, RING as REAL } from './real/west-ground.js';
import { track, off, turn, plate, kerbs, Marks, Pools, LIT } from './crossroads.js';
import { cocoon } from './landmarks.js';
import { broad } from 'models/broad.js';
import { plantOut, likeness } from 'models/leaves.js';
import { ROAD, SLABS, worn, paint, eyeAt } from './streetside.js';
import { hedge, inShade } from './hedge.js';
import { damp, Strokes, inTheWet } from './damp.js';
import { Glows, farCar } from './rails.js';
import { car, guard } from './streetkit.js';
import { cityBus } from './citybus.js';
import { walkLight, busStop, strolls } from './kerbside.js';
import { birds } from './city.js';
import { country, Wood, BROAD } from './grove.js';
import { rushhour, Trails } from './rushhour.js';
import { roundBeam, ringAt, RING } from './roundbeam.js';
import { light } from './lights.js';

const { sin, cos, max, min, abs, hypot, floor, round, ceil } = Math, RAD = PI / 180, S2 = Math.SQRT1_2, LEAD = 3.5 /* how far before the line's middle the camera's focus lies, camera.js */, plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
// M: a metre of the survey here; E: where a spot of the survey lies before the line's middle at b0; KERB: how much lower the road lies than the pavements; TALL: how much of their height the houses keep
const M = 1.9, E = ([u, s]) => [72.5 + M * u, M * s - 4], KERB = 0.24, TALL = 0.86;
const CYCLE = 4;      // (so many beats from green to green)

// The green of the place, in metres of the survey. TREES: [ahead, right, size], where the crowns are on the photograph from the air; rows at a kerb leave the lamps between them free.
// BEDS: dark ground under them; GREENS: what is clipped low, [width, height in our metres, corner, corner, ...]
const row = (n, u, s, du, ds, k) => Array.from({ length: n }, (_, i) => [u + i * du, s + i * ds, k]);
const TREES = [
  // the forecourt of the tower on the left: along the arm, behind the corner, beside the road ahead
  [9.6, -23.6, 0.92], [10.6, -39.8, 1], [13, -55.6, 1], [16, -71.4, 1], [16.6, -31.4, 0.92], [18, -47.4, 1], [21, -63, 1], [24.2, -22, 0.96], [28, -14.4, 0.84], [27, -38, 1], [41, -11.6, 0.94], [38.6, -20, 0.9], ...row(6, 61.2, -8.4, 15.8, 0, 0.62),
  // the garden of the tower in the middle: small round ones at the kerb, behind them the old ones
  ...row(7, 37.5, 13, 15.8, 0.05, 0.6), [29, 22, 0.86], [27.4, 28.8, 0.92], [37.6, 25.8, 0.86], [35.4, 33.6, 1], [47.6, 20.8, 0.78], ...row(6, 30.8, 39.2, 7.6, 13.8, 1), [38.2, 43.8, 1], [45, 56.8, 1], [53, 70, 1], [61, 84, 1],
  // across the arm on the right
  ...row(6, 0.6, 45.8, 7.6, 13.8, 1), ...row(4, -6, 53.2, 7.6, 13.8, 1), [-13, 47, 0.95], [-16, 59, 1], [-8, 70, 1], [-24, 66, 1], [-16, 79, 1]];
const BEDS = [[[13, -18], [17.6, -14.2], [24, -12.6], [32, -12.2], [33, -17], [31, -26], [30, -44], [26, -70], [18, -76], [14.4, -70], [12.8, -56], [10.4, -41], [9.6, -29], [8.8, -20]],
  [[24.4, 25.4], [26.4, 20.8], [31, 18], [47, 17.6], [49.5, 22], [46.4, 28], [44.6, 36], [46.6, 45], [52, 52.5], [64, 64], [80, 84], [90, 122], [76, 124], [60, 93], [45, 66.4], [33.4, 45.4], [26.8, 33.8]],
  [[-0.4, 43.4], [7.6, 57.9], [17.8, 76.4], [40, 117], [28, 122], [4, 92], [-14, 86], [-30, 70], [-20, 42], [-10, 41]]];
const GREENS = [[2.6, 1.5, [8.8, -19.5], [9.8, -29], [10.6, -41], [13, -56]], [4.6, 1.7, [13.4, -17.4], [17.8, -13.6], [24, -12], [32, -11.6]], ...[[40, 51], [55.5, 67], [71, 83]].map(([a, b]) => [2.2, 1.4, [a, -6.2], [b, -6.2]]), ...[[32, 43.5], [47.5, 59], [63.5, 75], [79, 91]].map(([a, b]) => [2.2, 1.4, [a, 12.8], [b, 12.9]]),
  [4.4, 1.7, [25, 29.5], [24.2, 25], [26.2, 20.4], [31, 17.6], [47, 17.2]], [4.4, 1.7, [26.6, 33.4], [33.4, 45], [45, 66]], [2.4, 1.5, [-0.4, 43.4], [7.6, 57.9], [17.8, 76.4]],
  // (down the middle of the two wide arms)
  [2.0, 1.5, [-5.6, -15], [-5.1, -24], [-4.6, -32.5]], [2.0, 1.5, [9.6, 30.2], [25, 58], [42, 88.5]], [2.0, 1.5, [42, 88.5], [60, 117], [76.6, 143]]];
// (the survey's plan is in half metres, one number after the other)
const half = (q) => Array.from({ length: q.length / 2 }, (_, i) => E([q[2 * i] / 2, q[2 * i + 1] / 2]));
const within = (P, u, s) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > s) !== (e > s) && u < (d - a) * (s - b) / (e - b) + a) c = !c; } return c; };

// ---------------------------------------------------------------- the three hours
const sun = (az, el, colour, k, line) => { const c = cos(el * RAD) * 40, a = cos(az * RAD) * c, r = sin(az * RAD) * c; return { colour, k, line, x: (a - r) * Math.SQRT1_2, z: (a + r) * Math.SQRT1_2, y: sin(el * RAD) * 40 }; };
const of = ([L, F], o, f, q) => [{ ...L, ...o, film: { ...L.film, ...f } }, { ...F, ...q }];
// (it rises ahead of us and climbs into the gap between the two towers at the end of the avenue: anywhere else at this height a tower would stand before it. The road shines, and all that
// stands on it throws its shade toward us)
export const RINGLIGHT = {
  night: of(light.cityNight, { sun: sun(0.4, 7, 0x9fb0d0, 0.40, 2.4), sky: 0x4a5a70, ground: 0x30363e, hemi: 1.05, air: 0x24344a, fog: [140, 900], exposure: 1.10, bloom: 0.62, con: 1.08, sat: 1.0 }, { zen: 0x0d1424, mid: 0x182438, hor: 0x2e4258, lit: 0x5a6474, sh: 0x141c2a, star: 0.55, cum: 0.5, deck: 0.15, heapAt: 0.325, heapWide: 2, high: 0.35 }, { shade: [0.92, 0.98, 1.06], lift: 0.16, rimK: 0.5 }),
  dawn: of(light.cityDawn, { sun: sun(0.4, 7, 0xffc4a0, 1.5, 1.3), sky: 0x90a4d0, ground: 0x30323c, hemi: 0.95, air: 0x66709a, fog: [160, 1100], exposure: 1.08, bloom: 0.6, con: 1.1, sat: 1.04 }, { zen: 0x04182c, mid: 0x223c62, hor: 0xf4d6d2, squeeze: 0.56, lit: 0xe6c8c4, sh: 0x5a6890, sunC: 0xffcf9a, sunE: 0.03, disc: 0, flare: 0, star: 0.05, cum: 0.7, deck: 0.35, heapAt: 0.325, heapWide: 2, high: 0.12 }, { shade: [0.86, 0.94, 1.10], lift: 0.12, rim: [1, 0.80, 0.78], rimK: 0.25, air: 0.03, leak: 0 }),
  // (the minute it comes over the edge: gold low down, rose on the clouds, blue still over us)
  rise: of(light.cityDawn, { sun: sun(0.4, 8, 0xffb070, 4.6, 0.9), sky: 0x94a6dc, ground: 0x5c5058, hemi: 1.0, air: 0xb098a8, fog: [170, 1200], exposure: 1.06, bloom: 0.62, con: 1.12, sat: 1.10 }, { zen: 0x16407e, mid: 0x6c8cc4, hor: 0xffc890, squeeze: 1.0, lit: 0xffc8b0, sh: 0x7478ac, sunC: 0xffc070, disc: 1, flare: 0.8, star: 0, cum: 0.9, deck: 0.5, heapAt: 0.325, heapWide: 2, high: 0.3 }, { shade: [0.86, 0.90, 1.12], lift: 0.14, rim: [1, 0.78, 0.54], rimK: 0.9, air: 0.03, leak: 0 }),
  day: of(light.crossing, { sun: sun(0.4, 17, 0xffd9a8, 6.6, 0.6), sky: 0xa8c0f0, ground: 0x9a94a0, hemi: 1.12, air: 0xc8d6ea, fog: [220, 1500], bloom: 0.5, con: 1.14, sat: 1.10 }, { zen: 0x1f5fb8, mid: 0x74b0e6, hor: 0xe6ecf4, disc: 1, flare: 0.5, cum: 1, deck: 0.42, heapAt: 0.325, heapWide: 2, high: 0.2 }, {}),
};
export const RINGHOURS = [[0, ...RINGLIGHT.night], [0.14, ...RINGLIGHT.night], [0.34, ...RINGLIGHT.dawn], [0.50, ...RINGLIGHT.rise], [0.62, ...RINGLIGHT.rise], [0.90, ...RINGLIGHT.day], [1, ...RINGLIGHT.day]];
// One night, sunrise and morning without a halt: the sun comes up out of the gap at the end of the avenue and climbs all the time, the clouds race. For place() its keys, for W.rush() its wind
export const RISING = (k) => [45.4, 24 * k - 7.5];
export const ringDay = (from, to) => lapse(from, to, RINGHOURS, { path: RISING, wind: 3400 });
export const ringKeys = (from, to) => ringDay(from, to).keys;

// ---------------------------------------------------------------- the tall ones by hand. s: how much of their true height they have: one looks up at them with a lens that must also show the line
function nomura(k, s) { return highrise(k, { w: 53.4, d: 35.6, n: 50, fh: 3.75 * s, g: 17 * s, seed: 4, kind: 'bands', share: 6, bay: 2.05, pier: [0.62, 0.26], sill: [1.86 * s, 0.20], head: 0.14, ledge: 0, deep: 0.55, corner: 3.4, col: 0x5a6068, trim: 0x6a7078, tint: 0xd4dee8, edge: 0x9a938c, crown: 5, ends: { kind: 'fins', bay: 1.75, pier: [0.62, 0.85], sill: [1.7 * s, 0.30], ledge: 0.1, deep: 0.85, col: 0xb4aca4, trim: 0x8c867f, tint: 0xb9c4d0 }, shaft: [10.4, 2.6, 184 * s, 0xe6dccd] }); }
function center(k, s) { return highrise(k, { w: 62.6, d: 43.4, n: 52, fh: 3.75 * s, g: 17 * s, seed: 7, kind: 'fins', share: 5, eyes: true, comb: true, plants: [17, 18, 33, 34], bay: 3.0, pier: [0.80, 0.62], sill: [1.56 * s, 0.14], ledge: 0, deep: 0.62, corner: 4.0, cut: 2.1, col: 0xa8a2a2, low: 0x2e3038, post: 0x46504e, trim: 0x2a2b33, tint: 0xe6eaf0, edge: 0x3c4444, crown: 4.6,
  ends: { kind: 'fins', bay: 3.0, pier: [0.80, 0.24], sill: [1.62 * s, 0.08], ledge: 0, deep: 0.40, cut: 2.1, col: 0x8a8590, low: 0x3a3a46, post: 0x4c4c58, trim: 0x2a2b33, tint: 0xd6dce6 } }); }
// pale walls at its ends, between them rows of small windows, white ribs over them
function skirt(k, s) { return highrise(k, { w: 56.3, d: 31.5, n: 44, fh: 4.15 * s, g: 16 * s, seed: 9, kind: 'stone', share: 4, bay: 2.62, pier: [0.92, 0.62], sill: [1.55 * s, 0.34], head: 0.42, ledge: 0, deep: 0.62, corner: 2.0, col: 0x868690, trim: 0x74747e, tint: 0xccd4e0, edge: 0xd2ccc6, crown: 5, shaft: [27, 1.1, 196 * s, 0xe4dfd8] }); }
// black steel and glass; the great braces are on its other sides
function black(k, s) { return highrise(k, { w: 59.4, d: 45.5, n: 53, fh: 3.75 * s, g: 17 * s, seed: 12, kind: 'glass', share: 3, bay: 3.05, pier: [0.42, 0.36], sill: [0.95 * s, 0.24], head: 0.20, ledge: 0.10, deep: 0.36, corner: 1.0, col: 0x39434c, trim: 0x5a666f, tint: 0xc4d2dc, edge: 0x4a555e, crown: 6 }); }

// ---------------------------------------------------------------- a lamp of the avenue: a straight post, an arm to each side
const twin = () => once('twin lamp', () => { const k = new Kit(6), c = 0x55606c, H = 14.2; k.add(new THREE.CylinderGeometry(0.12, 0.24, H, 10), c, METAL, 0, H / 2, 0); k.add(new THREE.CylinderGeometry(0.36, 0.40, 1.0, 10), c, METAL, 0, 0.5, 0); k.add(plain(4.4, 0.15, 0.17), c, METAL, 0, H, 0); for (const e of [-1, 1]) { k.add(plain(1.65, 0.20, 0.66), c, METAL, e * 2.7, H + 0.06, 0); k.add(plain(1.35, 0.06, 0.50), 0xe9ecea, GLAZE, e * 2.7, H - 0.07, 0); } const o = craft(k.geo(0)); o.name = 'lamp of the avenue'; return o; });

// how far it is to the nearest piece of the line's way (L: [[u, s], ...])
// (asked for every car in every picture: the pieces lie ready as plain numbers, and nothing is made on the way)
const nearTo = (L) => { const n = max(0, L.length - 1), Q = new Float64Array(n * 5); for (let i = 0; i < n; i++) { const a = L[i], b = L[i + 1], x = b[0] - a[0], y = b[1] - a[1]; Q.set([a[0], a[1], x, y, x * x + y * y || 1], i * 5); }
  return (u, s) => { let m = 1e18; for (let i = 0; i < n * 5; i += 5) { const a = u - Q[i], b = s - Q[i + 1], x = Q[i + 2], y = Q[i + 3], t = (a * x + b * y) / Q[i + 4], k = t < 0 ? 0 : t > 1 ? 1 : t, c = a - x * k, d = b - y * k, e = c * c + d * d; if (e < m) m = e; } return Math.sqrt(m); }; };
// a line of numbers: every `step` from a to b, before and after them some that lie far apart
const ruler = (a, b, step, more) => [...more.filter((v) => v < a), ...Array.from({ length: ceil((b - a) / step) + 1 }, (_, i) => a + i * step), ...more.filter((v) => v > b + step)];
function carpet(at, U, S, high) { const P = [], I = [], n = S.length; U.forEach((u, i) => S.forEach((s, j) => { const q = at(u, s), c = i * n + j; P.push(q.x, high(u, s), q.z); if (i && j) I.push(c - n - 1, c, c - 1, c - n - 1, c - n, c); })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g; }
// the round hall in the garden at the foot of the tower in the middle: glass between ribs, a flat cone of copper gone green over it
const hall = (skin) => { const g = new THREE.Group(), k = new Skin(), R = 25, n = 36, H = 15, w = 2 * R * Math.tan(PI / n); k.dirt = 0.4; for (let i = 0; i < n; i++) { k.on(i / n * TAU, R); k.box(0, 0, -0.5, w, 1.2, 0.5, 0x8d8379, PANEL); k.pane(0, 1.2, -0.4, w - 0.5, H - 4, OFFICE, 3 + (i >> 2)); k.box(0, H - 2.8, -0.5, w, 2.8, 0.7, 0xb5aa9c, PANEL); k.box(w / 2, 0, -0.5, 0.55, H, 1.2, 0x9b9083, PANEL); } g.add(k.mesh('the round hall', skin));
  const q = new Kit(3); q.add(new THREE.CylinderGeometry(R + 1.6, R + 1.6, 0.6, 72), 0x8aa79b, PAINT, 0, H + 0.3, 0); q.add(new THREE.ConeGeometry(R + 1.5, 8.5, 72), 0x9dbbae, PAINT, 0, H + 4.8, 0); for (let i = 0; i < 48; i++) q.add(plain(0.12, 0.14, hypot(R + 1.5, 8.5)), 0x86a598, PAINT, sin(i / 48 * TAU) * (R + 1.5) / 2, H + 4.9, cos(i / 48 * TAU) * (R + 1.5) / 2, { ry: i / 48 * TAU, rx: Math.atan2(8.5, R + 1.5) }); g.add(craft(q.geo(0))); g.name = 'the round hall'; return g; };

export function* signals(W, B0, B1, { seed = 23, hour = null, apart = [] } = {}) {
  const r = rng(seed), RY = PI / 4, f0 = focusAt(B0, false, {}), home = { x: f0.x - LEAD * S2, z: f0.z - LEAD * S2 }, at = (u, s) => ({ x: home.x + (u - s) * S2, z: home.z + (u + s) * S2 }), put = (o, u, s, y = 0, ry = 0, solid = false) => { const q = at(u, s); W.add(o, q.x, q.z, { y, ry: RY + ry, solid }); return o; };
  const L = []; for (let b = B0 - 3 * K; b < B1 + 2 * K; b += 0.25 * K) { const p = posAt(b), x = p.x - home.x, z = p.z - home.z; L.push([(x + z) * S2, (z - x) * S2]); } const near = nearTo(L), level = [[[-19.2, -9.05], [10.6, -9.05]], [[16.9, 20.8], [-5.2, 28.8]]].map((q) => nearTo(q.map(E))), high = (u, s) => { let m = near(u, s); for (let i = 0; i < level.length; i++) m = min(m, level[i](u, s) - 4); return lerp(-0.015, -KERB, smooth(clamp((m - 4.2) / 5.5))); };
  // may something so wide and so high stand here? Off the way, not between the line and whoever looks, not big before the lens
  const free = (u, s, w, h, low = 0) => { const q = at(u, s); return near(u, s) > w + 2.4 && W.clear(q.x, q.z, { hw: w, H: h, low }); };
  // ---- what stands far above the street: in it x counts to the left, z ahead (home is its 0)
  const set = new THREE.Group(), hang = (o, u, s, y = 0, ry = 0) => { o.position.set(-s, y, u); o.rotation.y = ry; set.add(o); return o; }, inSet = { at: (u, s) => { const [a, b] = E([0, 0]); return { x: -(b + s), z: a + u }; }, RY: 0 }; set.name = 'the crossing'; W.whole(W.add(set, home.x, home.z, { ry: RY }));      // (the towers are there before the front comes to them, or there would be nothing behind the first metres of the pavement)
  // ---- the hour
  const H = hour || held({ N: { value: 1 }, O: { value: 0.12 }, U: { value: 0.7 }, L: { value: 1 }, G: { value: 1 } }), climb = held({ value: 0 }), wet = held({ value: 1 }), dry = held({ value: 0 }), dim = held({ value: 0.5 }), dusk = held({ value: 1.2 }), bark = held({ value: 0.5 }), onRoad = held({ value: 1 }), onSlabs = held({ value: 1 }), { skHor: low, skMid: over, skSunV: way0 } = skyUniforms();
  if (!hour) W.each(() => { const c = low.value, d = smooth(clamp(((c.r + c.g + c.b) / 3 - 0.07) / 0.36)); H.L.value = 1 - smooth(clamp(d * 1.4 - 0.42)); H.O.value = lerp(0.12, 0.010, d); H.U.value = lerp(0.8, 0.03, d); H.G.value = H.N.value = lerp(1, 0.1, d); });      // (how light the horizon is: the city goes by that too)
  W.each(() => { const c = over.value; dry.value = smooth(clamp(((c.r + c.g + c.b) / 3 - 0.09) / 0.09)); wet.value = 1 - dry.value; dusk.value = lerp(1.2, 3, wet.value); bark.value = 0.42 * dusk.value; dim.value = lerp(0.12, 0.86, smooth(clamp((way0.value.y - 0.06) / 0.3))); climb.value = 0.36 * H.L.value; onRoad.value = 4.6 * H.L.value; onSlabs.value = 3.4 * H.L.value; });      // (rain fell at night and dries in the morning; a low sun does not get down between the houses)
  // ---- the tall ones first, for their shade
  const shade = [], stand = [], red = [], tower = (T, k, p, ry, name, tops) => { const [u, s] = E(p), q = at(u, s); stand.push([k, u, s, ry, name]); shade.push({ x: q.x, z: q.z, w: T.w * M, d: T.d * M, ry: RY + ry, h: T.H * M }); for (const [a, b] of tops) red.push([...E([a, b]), (T.H + 1) * M]); };
  { const k = new Skin(); tower(nomura(k, TALL), k, [60.3, -66.2], PI, 'the tower on the left', [[42, -40], [42, -92]]); } yield; { const k = new Skin(); tower(center(k, TALL), k, [117, 66], 2.053, 'the tower in the middle', [[79, 62.5], [134, 33], [99, 98]]); } yield;
  { const k = new Skin(); tower(skirt(k, TALL), k, [136.5, -57.5], PI, 'the tower with the pale ends', [[121, -30], [121, -84]]); } yield; { const k = new Skin(); tower(black(k, TALL), k, [-44, 100], 2.11, 'the black tower', []); } yield;
  for (const [p, w, d, ry, h] of [[[247.6, 32], 28, 28, 0, 200], [[258, -45], 60, 44, 0.4, 124]]) { const q = at(...E(p)); shade.push({ x: q.x, z: q.z, w: w * M, d: d * M, ry: RY + ry, h: h * TALL * M }); }
  const R = sunRun(shade, W.sun), skin = skinMat(R, { night: H.N, on: H.O, climb, warm: 0.72, under: 0.9, name: 'the crossing' }); W.before(() => R.turn()); for (const [k, u, s, ry, name] of stand) { const o = k.mesh(name, skin); o.scale.setScalar(M); hang(o, u, s, 0, ry); } yield;
  { const o = cocoon({ lit: H.O, air: 0.22 }), [u, s] = E([247.6, 31.9]); o.scale.set(M, M * TALL, M); hang(o, u, s, 0, PI); red.push([u, s, 205 * TALL * M]); } yield;
  // the rest of the west side as it is, and what lies beyond the station
  { const o = real(W, west, inSet, { k: M, high: TALL, but: [93, 99, 100, 101, 103, 107, 110, 125, 126, 127, 192, '損保ジャパン本社ビル', 'モード学園コクーンタワー', '新宿三井ビル'], keep: (b) => hypot(b.u, b.s) < 420 && near(...E([b.u, b.s])) > 34, lit: 0.55, on: H.U, air: 0.55, name: 'west Shinjuku' }); set.add(o.group); const p = real(W, side_, inSet, { k: M, high: TALL, keep: (b) => b.s > 172 + 0.62 * max(0, b.u) && b.u > 0.36 * b.s, lit: 0.55, on: H.U, air: 0.55, name: 'west Shinjuku, further round' }); set.add(p.group); } yield;
  { const o = hall(skin); hang(o, ...E([60, 36.1])); for (const [u, s] of [[52, -17.5], [73, -18]]) { const k = new Kit(4), [a, b] = E([u, s]); k.add(plain(12, 0.34, 19), 0xa9bcb8, GLAZE, 0, 7.4, 0); for (const x of [-6, 0, 6]) k.add(plain(0.24, 0.42, 19), 0x6c7476, METAL, x, 7.1, 0); for (const z of [-9.4, -3.1, 3.1, 9.4]) { k.add(plain(12.2, 0.3, 0.2), 0x6c7476, METAL, 0, 7.15, z); for (const x of [-5, 5]) k.add(plain(0.34, 7.1, 0.34), 0x7d8587, METAL, x, 3.55, z); } const q = craft(k.geo(0)); q.name = 'glass roof before the tower'; hang(q, a, b); } } yield;
  // ---- the beam. Its posts stand on the corners; the lamps for the walkers under it have posts of their own
  const [RU, RS] = E([REAL.u, REAL.s]), steel = skinMat(R, { night: H.L, under: 0.95, name: 'round beam' }), POSTS = [-0.28, 1.06, 2.39, -2.29], beam = roundBeam({ L: H.L, skin: steel, posts: POSTS,
    heads: [[-0.50, PI], [0.16, PI + 0.5], [PI + 0.44, PI], [PI + 0.14, PI], [0.30, 0], [-0.05, 0], [PI - 0.22, 0], [PI / 2 + 0.05, PI / 2, 1], [PI / 2 + 0.3, PI / 2, 1], [-PI / 2 - 0.2, PI / 2, 1], [-PI / 2 + 0.25, -PI / 2, 1], [-PI / 2 - 0.05, -PI / 2, 1], [PI / 2 - 0.2, -PI / 2, 1]],
    signs: [[-0.42, 'ways'], [-0.33, 'koshu'], [-0.24, 'here'], [PI + 0.28, 'ways', -1], [PI + 0.02, 'koshu', -1], [PI - 0.25, 'here', -1], [PI / 2 + 0.16, 'street', -1], [-PI / 2 + 0.1, 'street', -1]] }); hang(beam.group, RU, RS); yield;

  // ---- the four arms: the middle of each from the crossing outward, how far it is to the kerb on its left and on its right
  const arm = (P, left, right) => ({ T: track(P.map(E)), left, right }), AHEAD = arm([[17, 3.4], [60, 3.3], [140, 3.2], [330, 3]], 15.4, 16.5), LEFT = arm([[-5.9, -14], [-4.5, -33.5], [-2.2, -60], [4.1, -131], [8, -175]], 21.5, 19), RIGHT = arm([[2.5, 17.5], [8.5, 28], [42.5, 89.5], [77, 143.7]], 15.5, 24.6), NEAR = arm([[-20, 9.5], [-25.7, 12.9], [-75.7, 47.1], [-120, 77]], 26.4, 14.7);
  const pools = new Pools({ at, RY }, [-90, -200, 420]), glow = new Glows(W, 420), strokes = new Strokes(W, 190, -KERB);
  // the lamps under the beam: what each throws on the road, and on whoever stands there
  const under = beam.lamps.map(([x, z], i) => { const u = RU + z, s = RS - x, q = at(u, s); pools.add(u, s, 11, 0xffa860, 0.95); return { ...q, l: W.lamp(q.x, q.z, { colour: 0xffa860, reach: 10, k: 0.5, on: true }), f: i % 2 ? null : strokes.next() }; }), halos = beam.halos.map((h) => { const q = at(RU + h.z, RS - h.x); return { ...h, x: q.x, z: q.z, f: glow.next() }; });
  // the lamps of the avenues
  const posts = [], tops = [], lampAt = []; for (const [{ T, left, right }, from, till] of [[AHEAD, 24, 260], [LEFT, 34, 200], [RIGHT, 30, 210], [NEAR, 46, 170]]) for (let d = from, i = 0; d < min(T.L - 4, till); d += 15, i++) { const e = i % 2 ? 1 : -1, p = off(T.at(d), e > 0 ? left + 1.6 : -right - 1.6), [u, s, hu, hs] = p; if (!free(u, s, 0.4, 14.4)) continue; const q = at(u, s); posts.push([q.x, 0, q.z, RY + turn(hu, hs)]); lampAt.push([u, s, 3.4]); const [a, b] = off(p, -e * 2.7), t = at(a, b); pools.add(a, b, 13, 0xffd2a0, 0.8); tops.push({ ...t, f: glow.next(), g: tops.length < 26 ? strokes.next() : null }); }
  for (const m of W.many(twin(), posts, { shadow: false })) m.name = 'lamp of the avenue'; pools.done(); const reds = red.map(([u, s, y]) => ({ ...at(u, s), y, f: glow.next() })); yield;

  // ---- the ground: tar that is wet by night, plots of pale slabs a kerb higher, green islands down the middle of the wide arms
  const lay = (p, colour, name, k, base = 1) => shaded(groundMat(p + LIT, { colour, name: 'beam ' + name, ...pools.lit(k, base) }), R), flat = (g, m, name) => { const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); return o; };
  const soil = lay('c *= 0.72 + 0.5 * gN(p * 1.3);', 0x4c5a40, 'under the green', onSlabs);
  W.whole(flat(carpet(at, ruler(-60, 200, 1.6, [-500, -220, -100, 260, 420, 900]), ruler(-60, 62, 1.6, [-700, -260, -110, 110, 260, 900]), high), damp(lay(ROAD, 0x686a70, 'road', onRoad), { value: 1 }, { dry }), 'street')); yield;
  { const slabs = lay(SLABS, 0xaaa19f, 'slabs', onSlabs), k = new Kit(8), short = (P) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], n = near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 60 ? ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2) : 1; return Array.from({ length: n }, (_, j) => [lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); });
    for (const P of land) { const Q = P.map(half); flat(plate(at, Q), slabs, 'pavement'); for (const q of Q) kerbs(k, short(q), { w: 0.42, h: KERB + 0.04, colour: 0xb9b4b2, y: -KERB, keep: (u, s) => near(u, s) > 3.4 && hypot(u - 70, s - 13) < 260 }); }
    for (const P of isles) { const q = half(P[0]); flat(plate(at, [q], -0.06), soil, 'island'); kerbs(k, short(q), { w: 0.34, h: KERB, colour: 0xb9b4b2, y: -KERB }); } const o = craft(k.geo(0)); o.name = 'kerbs'; put(o, 0, 0); } yield;
  { const lit = way(W, B0 - 1.2, B1, { kind: 'city', y: 0.03, glow: 0.26, matte: true }); W.each(() => { for (const o of lit) o.material.emissiveIntensity = 0.26 * max(H.L.value, H.N.value); }); }   // (on a wet road at night the yellow line would be as dark as the road: it has a little light of its own until morning)
  // the paint: four zebras, where to stop, the lanes
  { const P = new Marks(at, (u, s) => high(u, s) + 0.035), stop = ({ T }, d, a, b) => { const [u, s, hu, hs] = off(T.at(d), -(a + b) / 2); P.bar(u, s, b - a, 0.85, hu, hs); }, lanes = ({ T }, list, from) => { for (const [o, dash] of list) P.along(T, o, dash ? { from, dash: 5.7, gap: 5.7 } : { from, dash: 6, gap: 0, w: 0.28 }); };
    P.zebra(E([-19.2, -9.05]), E([10.6, -9.05]), 14.4); P.zebra(E([19.45, -4.4]), E([19.45, 11.8]), 11.4); P.zebra(E([16.9, 20.8]), E([-5.2, 28.8]), 13); P.zebra(E([-23.4, 2.0]), E([-14.2, 22.2]), 10.6);
    stop(AHEAD, 20.6, 0.6, 15.6); stop(LEFT, 4.4, 0.6, 17.6); stop(RIGHT, 27.5, 1.4, 23); stop(NEAR, 11.6, 0.6, 14); lanes(AHEAD, [[0, 0], [-8.4, 1], [7.7, 1]], 22); lanes(LEFT, [[-6.9, 1], [-13.1, 1], [6.9, 1], [13.1, 1]], 7); lanes(RIGHT, [[-7.6, 1], [-13.7, 1], [7.5, 1]], 30); lanes(NEAR, [[0, 0], [-7.4, 1], [7.4, 1], [14.6, 1]], 14);
    // (short dashes that lead the wheels through the middle)
    for (const [a, b] of [[[-12, 6.4], [14, 3.4]], [[-3, 17], [-4, -4]]]) P.along(track([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b].map(E), 1), 0, { dash: 1.9, gap: 3.4 }); W.add(P.mesh(worn(R, pools.lit(onRoad)))); const S = []; for (const [T, o, d] of [[AHEAD.T, 7.6, 34], [AHEAD.T, 7.6, 62]]) arrow(S, at, RY, ...off(T.at(d), o).slice(0, 2), true); W.add(paint(S, worn(R)), 0, 0, { y: 0.03 - KERB }); }
  yield;

  // ---- the green: old zelkovas with dark ground under them, clipped green along the kerbs and round the gardens, woods between the towers
  const trunks = [], plot = (P) => P.map(E), beds = BEDS.map(plot), hedges = GREENS.map(([w, , ...P]) => [nearTo(plot(P)), w / 2]);
  { const T = [], WIDE = 5.4 * M, away = [[RU, RS, RING.R + 1.6, RING.R - 1.6], [...E([60, 36.1]), 26.6, 0]], sites = [...lampAt, ...[[52, -17.5], [73, -18]].map((p) => [...E(p), 10])];
    // (a crown gives way to what is beside it: it moves off the beam and the hall, and beside a lamp it is smaller)
    for (const [u, s, k0] of TREES) { let [a, b] = E([u, s]), k = k0; for (const [cu, cs, out, inn] of away) { const d = hypot(a - cu, b - cs) || 1, w = WIDE * k, to = d > (out + inn) / 2 ? max(d, out + w) : min(d, inn - w); a = cu + (a - cu) * to / d; b = cs + (b - cs) * to / d; } for (const [c, d, w] of sites) k = min(k, (hypot(a - c, b - d) - w) / WIDE); if (k < 0.45 || !free(a, b, 5.5 * k, 21 * k, 7 * k)) continue; const q = at(a, b); trunks.push([a, b]); T.push([q.x, 0, q.z, r() * TAU, M * k, eyeAt(W, q.x, q.z)]); }
    // (three shapes; those the camera comes near to are drawn leaf by leaf while it is there)
    const crown = { sun: dim, sky: dusk }, stem = { sun: dim, sky: bark, tint: 0xa4a8ac }, tone = (o) => o.traverse((m) => { if (m.isMesh) inShade(m, m.material.userData.leaf ? crown : stem); });
    [[2, 0x35552f, 0x243f25], [5, 0x2f5033, 0x1f3b28], [9, 0x3d5c2e, 0x2a4526]].forEach(([n, c, c2], j) => { const t = broad({ kind: 'keyaki', seed: n, height: 11, clump: 1.0, leaf: 1.5, odd: 0.25, near: 16, ...likeness([c, c2]) }), L = T.filter((_, i) => i % 3 === j); t.name = 'zelkova'; for (const [own, o] of [[L.filter((p) => p[5] < 44), { apart: true }], [L.filter((p) => p[5] >= 44), { light: true }]]) if (own.length) for (const m of plantOut(W, t, own.map((p) => p.slice(0, 5)), { hard: false, ...o })) tone(m); }); yield;
    for (const P of beds) flat(plate(at, [P], 0.05), soil, 'bed'); const g = new THREE.Group(); GREENS.forEach(([w, h, ...P], i) => g.add(hedge(plot(P).map(([u, s]) => { const q = at(u, s); return [q.x, q.z]; }), { h, w, seed: 3 + i, thick: 1.5, step: 0.9 }))); g.name = 'hedges'; W.add(inShade(g, crown), 0, 0, { y: -0.04 }); yield;
    const air = country(W, { clear: 60, reach: 700, most: 0.5, floor: -6, mist: 0 }), wood = new Wood(120, 24), D = [0x3f5c3a, 0x35523a, 0x4c6a3c, 0x2f4a36, 0x58743f], add = (u, s, h) => wood.add(BROAD + floor(r() * 5), -s, -0.6, u, h, D[floor(r() * 5)], { seed: r() });
    for (let i = 0; i < 260; i++) { const u = 200 + r() * 420, e = r() < 0.5 ? -1 : 1; add(u, 2 + e * (24 + r() ** 1.5 * 150), 14 + r() * 10); } for (let i = 0; i < 90; i++) { const [u, s] = off(RIGHT.T.at(120 + r() * 160), r() < 0.5 ? 24 + r() * 60 : -34 - r() * 50); add(u, s, 13 + r() * 9); } set.add(wood.group(air, { name: 'trees at their feet' })); } yield;

  // ---- the traffic (rushhour.js): a night, a sunrise and a morning go by in fifteen beats, and so do the cars. The two streets take turns every two beats, as their lights do; once the line is
  // over the middle, only those beside it are left: with it on its left and its right, and toward it. o, l: metres left of the middle of the road, seen from the crossing
  const nearLane = (d, o) => off(NEAR.T.at(d), o).slice(0, 2), farLane = (d, o) => off(AHEAD.T.at(d), o).slice(0, 2), arm_ = (A, d, o) => off(A.T.at(d), o).slice(0, 2), turnOf = (b) => ((b - B0) % CYCLE + CYCLE) % CYCLE, ours = (b) => b > B0 + 13.6 || turnOf(b) < 1.7, theirs = (b) => turnOf(b) > 2.1 && turnOf(b) < 3.7, hub = [80, 1];
  const KINDS = [['taxi', 0x1c2340], ['car', 0xe9ebea], ['taxi', 0xf0b41c, { mark: 0xd8382a }], ['van', 0xf1f2f0], ['car', 0x20242a], ['taxi', 0x2f6b56], ['car', 0x8d1f28], ['van', 0x9fb3bd], ['car', 0x5c6470]];
  const LANES = (() => { const N = (o) => [150, 110, 70, 40, 18].map((d) => nearLane(d, o)), A = (l) => [22, 60, 140, 260, 400].map((d) => farLane(d, l)), fromL = (o) => [170, 120, 70, 36, 14].map((d) => arm_(LEFT, d, o)), toR = (o) => [26, 60, 110, 190].map((d) => arm_(RIGHT, d, o)), back = (P) => [...P].reverse();
    return [
      { P: [...N(-4.6), [66, 3.5], ...A(3.7)], open: ours, pace: 19 }, { P: [...back(A(-4.4)), [84, 9.5], [62, 11], ...back(N(4.6))], open: ours, pace: 17 }, { P: [...back(A(-12)), [86, 17.5], [64, 19], ...back(N(12))], open: ours, pace: 15, bus: 0.12 },
      // out of the street on the left and round into the road ahead: right beside the line
      { P: [...fromL(-13.4), [82, -20], ...A(12.6)], open: (b) => b > B0 + 9.5 || ours(b), near: [82, -20], pace: 18 },
      { P: [...fromL(-6.6), [76, 0], ...toR(6)], open: theirs, pace: 17 }, { P: [...back(toR(-6)), [66, 4], [54, -14], ...back(fromL(6.6))], open: theirs, pace: 18 }, { P: [...back(toR(-13)), [60, 4], [47, -14], ...back(fromL(13.6))], open: theirs, pace: 15, bus: 0.15 },
      { P: [...N(-11), [50, 0], [47, -14], ...back(fromL(13.6))], open: (b) => turnOf(b) < 1.7, near: [50, 0], pace: 15 },
      // the last that come toward us find the lights red, and halt behind their line
      ...[-4.4, -12].map((l) => ({ P: [...back(A(l)), farLane(8, l)], stop: farLane(24, l), most: 5, pace: 15 })),
    ].map((q) => ({ near: hub, ...q })); })();
  const way_ = []; for (let b = B0 - 3; b < B1 + 3; b += 0.125) { const p = posAt(b), x = p.x - home.x, z = p.z - home.z; way_.push([b, (x + z) * S2, (z - x) * S2]); }
  const eyes = (b) => [false, true].map((tall) => { const p = poseAt(focusAt(b, tall, {}), 0, b, tall).p, x = p[0] - home.x, z = p[2] - home.z; return [(x + z) * S2, (z - x) * S2, p[1]]; });
  const cars = yield* rushhour({ lanes: LANES, way: way_, eyes, B0: B0 - 1.2, B1: B1 + 0.6, kinds: KINDS.map((k) => k[0]), seed });
  // those near the camera with all they have, those further off as small ones (rails.js); one draw for each kind
  const fleet = new THREE.Group(), X = new THREE.Matrix4(), swarm = (o, n, name, shadow) => { const im = new THREE.InstancedMesh(o.geometry, o.material, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.name = name; im.frustumCulled = false; im.castShadow = shadow; const q = at(120, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, X.makeTranslation(q.x, -40, q.z)); fleet.add(im); return im; };
  const FULL = 14, MANY = 90, FAR_ = 62, fullOnes = KINDS.map((k) => swarm(car(...k), FULL, k[0], true)), small_ = swarm(farCar('car'), MANY, 'cars further off', true), tint = new THREE.Color(), buses = Array.from({ length: 5 }, () => { const o = cityBus({ night: 0.9, band: 0x2f7f9a, no: '宿75', to: '新宿駅西口', ad: 'ナナホシ 24h' }).clone(); o.traverse((m) => { m.frustumCulled = true; }); const q = at(120, 0); o.position.set(q.x, -40, q.z); fleet.add(o); return o; });
  for (let i = 0; i < MANY; i++) small_.setColorAt(i, tint.set(0xffffff)); fleet.name = 'cars'; W.add(fleet, 0, 0); const lampOf = Array.from({ length: 60 }, () => ({ f: [glow.next(), glow.next()], g: strokes.next() })), trails = new Trails(W, 520); yield;
  // (those that wait at the next lights, far down the road ahead: with their tails toward us)
  const far = farCar('car'), away = []; for (const [T, o, from] of [[AHEAD.T, 7.6, 190], [RIGHT.T, 4.8, 150], [RIGHT.T, 11, 150], [LEFT.T, 4.6, 150]]) for (let i = 0; i < 4; i++) { const [u, s, hu, hs] = off(T.at(from + i * 11.5 + r()), o), q = at(u, s), ry = RY + turn(hu, hs); away.push({ ...q, ry, f: [glow.next(), glow.next()] }); } { const im = new THREE.InstancedMesh(far.geometry, far.material, away.length), X = new THREE.Matrix4(), c = new THREE.Color(), COL = [0xc9cdd1, 0x1c1f26, 0xe9ebea, 0x2a3f6a, 0x8d1f28, 0x50565e]; away.forEach((q, i) => { im.setMatrixAt(i, X.makeRotationY(q.ry).setPosition(q.x, -KERB, q.z)); im.setColorAt(i, c.set(COL[i % 6])); }); im.name = 'cars far off'; im.castShadow = false; W.add(im); } yield;
  // ---- the lights that glow by themselves, and what they draw on the wet road
  W.each((b, dt, t, head) => { const l = H.L.value, w = l * wet.value; { const c = turnOf(b); beam.show(c < 1.6 ? 0 : c < 2.1 ? 1 : 2); } beam.update();
    for (const h of halos) h.f(h.x, h.y, h.z, h.size, h.colour, h.k()); for (const q of reds) q.f(q.x, q.y, q.z, 6.4, 0xff2a20, 0.9 * l); for (const q of tops) { q.f(q.x, 14.1, q.z, 3.4, 0xffd9a0, 0.75 * l); if (q.g) q.g(q.x, 14, q.z, 0.8, 0xffd2a0, 0.7 * w); } for (const q of under) { q.l.k = 0.5 * l; if (q.f) q.f(q.x, 10, q.z, 1.3, 0xffb478, 0.75 * w); }
    for (const q of away) for (const i of [0, 1]) q.f[i](q.x - 4.15 * sin(q.ry) + (i ? 1.08 : -1.08) * cos(q.ry), 1.26 - KERB, q.z - 4.15 * cos(q.ry) - (i ? 1.08 : -1.08) * sin(q.ry), 1.6, 0xff3020, 0.9 * l);
    const n = KINDS.map(() => 0), eye = eyes(b)[innerHeight > innerWidth ? 1 : 0]; let m = 0, bus = 0, lamp = 0; cars.each(b, (c, [u, s, hu, hs], _, d) => {
      const q = at(u, s), ry = RY + turn(hu, hs), y = high(u, s), away_ = hypot(u - eye[0], s - eye[1]), full = c.i >= 0 && away_ < FAR_ && n[c.i] < FULL; if (away_ > 330) return; X.makeRotationY(ry).setPosition(q.x, y, q.z);
      if (c.i < 0) { if (bus < buses.length) { const o = buses[bus++]; o.position.set(q.x, y, q.z); o.rotation.y = ry; } } else if (full) fullOnes[c.i].setMatrixAt(n[c.i]++, X); else if (m < MANY) { small_.setMatrixAt(m, X); small_.setColorAt(m++, tint.set(KINDS[c.i][1])); }
      if (l < 0.02) return; const fx = sin(ry), fz = cos(ry), wide = c.i < 0 ? 1.9 : 1.12, long = c.i < 0 ? 10.3 : 4.05, up = c.i < 0 ? 1.5 : 1.3, back = (eye[0] - u) * hu + (eye[1] - s) * hs < 0, z = back ? -long - 0.1 : long + 0.15, L = lampOf[lamp++];
      if (L) { [-wide, wide].forEach((x, i) => L.f[i](q.x + fx * z + fz * x, y + up, q.z + fz * z - fx * x, back ? 1.7 : 2.8, back ? 0xff2a1a : 0xfff0d4, (back ? 1.0 : 1.35) * l)); L.g(q.x + fx * z, y + up, q.z + fz * z, back ? 1.1 : 1.6, back ? 0xff3020 : 0xffe6c0, (back ? 0.6 : 0.8) * w); }
      // (the way it came in the last beat, drawn in the light of its lamps: a film that shows an hour in a second leaves its shutter open)
      if (away_ < 210) { let a = null; for (let i = 0; i < 4; i++) { const [pu, ps, au, as] = c.T.at(max(0, c.d(b - i * 0.42) + (back ? -long : long))), p = at(pu, ps), y = high(pu, ps) + up, x = (as + au) * S2 * wide, z = (as - au) * S2 * wide, v = [[p.x + x, y, p.z + z], [p.x - x, y, p.z - z]]; if (a) for (const e of [0, 1]) trails.add(a[e], v[e], 0.34, back ? 0xff3a1c : 0xffe2b4, (1 - (i - 1) / 3) ** 1.5 * 1.1 * l, (1 - i / 3) ** 1.5 * 1.1 * l); a = v; } } });
    fullOnes.forEach((o, i) => { o.count = n[i]; o.visible = n[i] > 0; o.instanceMatrix.needsUpdate = true; }); small_.count = m; small_.visible = m > 0; small_.instanceMatrix.needsUpdate = small_.instanceColor.needsUpdate = true; buses.forEach((o, i) => { o.visible = i < bus; }); for (let i = lamp; i < lampOf.length; i++) { for (const f of lampOf[i].f) f(0, -50, 0, 0, 0, 0); lampOf[i].g(0, -50, 0, 0, 0, 0); } trails.done(); });

  const lights = [];
  // ---- what stands at the kerbs: rails between the zebras, small lights for those on foot, where the bus stops
  { const rails = [], rail = (P, solid = false) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = floor(l / 4), hu = (b[0] - a[0]) / l, hs = (b[1] - a[1]) / l; for (let j = 0; j < n; j++) { const d = (l - n * 4) / 2 + j * 4 + 2, u = a[0] + hu * d, s = a[1] + hs * d; if (near(u, s) < 4.2 || !W.clear(at(u, s).x, at(u, s).z, { hw: 2, H: 1.9 })) continue; if (near(u, s) < 7) put(guard().clone(), u, s, 0, turn(hu, hs) + PI / 2, true); else { const q = at(u, s); rails.push([q.x, 0, q.z, RY + turn(hu, hs) + PI / 2]); } } } }, side = ({ T, left, right }, e, from, till) => { const P = []; for (let d = from; d <= min(till, T.L); d += 12) P.push(off(T.at(d), e > 0 ? left + 0.9 : -right - 0.9).slice(0, 2)); rail(P); };
    rail([[24.2, -1.6], [27.8, -6.2]]); rail([[107.2, 32], [113.8, 23.4]]); rail([[49, 42.4], [58, 48.2]]); side(NEAR, -1, 16, 90); side(NEAR, 1, 14, 100); side(LEFT, 1, 20, 90); side(LEFT, -1, 88, 130); side(RIGHT, -1, 30, 54); side(RIGHT, 1, 30, 140); side(AHEAD, 1, 96, 170); side(AHEAD, -1, 138, 190); W.many(guard(), rails, { shadow: false });
    const small = (u, s, hu, hs, free_) => { lights.push([u, s]); const [a, b] = [walkLight(0), walkLight(1)].map((o) => put(o.clone(), u, s, 0, turn(hu, hs))); W.each((t) => { const c = turnOf(t), go = free_ === 2 ? c > 2.3 && c < 3.6 : c < 1.4; a.visible = !go; b.visible = go; }); };
    small(33.6, -10.4, 1, 0, 1); small(98.6, -15.4, -1, 0, 1); small(107.6, 38.6, -0.94, 0.34, 1); small(58.8, 51.4, 0.94, -0.34, 1); small(21.6, 2.8, 0.41, 0.91, 0); small(47.6, 41.6, -0.41, -0.91, 0); small(117.4, -13.4, 0, 1, 2); small(118.4, 22.4, 0, -1, 2); put(busStop('警察署裏').clone(), 83.7, -52, 0, PI / 2); lights.push([83.7, -52]); const lids = manholes(at, RY, r, -30, 190, () => 6); lids.material.roughness = 1; lids.material.metalness = 0; W.add(lids, 0, 0, { y: 0.03 - KERB }); } yield;
  // ---- who is out at this hour: some wait at the kerb, some walk over the two zebras where one may, some along the pavements. Nobody comes between the line and whoever looks, and nobody
  // walks through a rail, a hedge or a tree: whoever is on foot stays on his plot, on the road only between two kerbs
  // (pigeons on the pavement: [u, s, how many, when they rise, from B0 to B1]. They fly up into the light, down the road)
  const FLOCKS = [[101, -21, 10, 0.64], [131, -19.5, 8, 0.73]]; FLOCKS.forEach(([u, s, n, when], i) => { const p = at(u, s), o = birds(W, p.x, p.z, { n, seed: seed + i, y: 0.02 }); o.scale.setScalar(0.85); W.onTap(lerp(B0, B1, when), () => o.fly()); });
  let folk = []; { const P = [], q = rng(seed + 9), lands = land.map((p) => half(p[0])), border = lands.map((p) => nearTo([...p, p[0]])), posts_ = [...trunks.map((p) => [...p, 1.6]), ...lampAt.map(([u, s]) => [u, s, 1.3]), ...POSTS.map((a) => [RU - (RING.R + RING.POST) * cos(a), RS + (RING.R + RING.POST) * sin(a), 2.2]), ...lights.map((p) => [...p, 1.2]), ...FLOCKS.map(([u, s]) => [u, s, 2.8]), ...apart];
    const clearOf = (u, s, road, room) => { const i = lands.findIndex((p) => within(p, u, s)); return near(u, s) > 2.4 && (road || i >= 0 && border[i](u, s) > room) && !beds.some((p) => within(p, u, s)) && hedges.every(([d, w]) => d(u, s) > w + 0.8) && posts_.every(([a, b, w]) => hypot(u - a, s - b) > w); };
    const one = (u, s, hu, hs, go, road = 0) => { const p = at(u, s), t = RY + turn(hu, hs); if (near(u, s) < 2.6 || !(go ? [-9.4, -7, -4.7, -2.3, 0, 2.3, 4.7, 7, 9.4] : [0]).every((l) => clearOf(u + hu * l, s + hs * l, road, go ? 1.7 : 0.8)) || !strolls(W, p.x, p.z, t, go) || P.some((f) => hypot(f[0] - p.x, f[1] - p.z) < 1.5)) return 0; P.push([p.x, p.z, t, go, 0.86, undefined, road ? -0.015 : 0]); return 1; }, some = (n, tries, f) => { for (let i = 0, k = 0; i < tries && k < n; i++) k += f(i); };
    for (const [u, s] of [[21.6, 0.4], [23.2, -1.8], [18.8, 1.4], [21.2, 2.4], [20.6, -2.8]]) one(u, s, 0.41 + 0.3 * (q() - 0.5), 0.91, 0); for (const [u, s] of [[41, 41.2], [43.6, 42.4], [39.4, 42.8], [45, 41.2]]) one(u, s, -0.41, -0.91 + 0.3 * q(), 0);
    some(6, 30, () => one(104.5 + q() * 10, -12.8 - q() * 3.4, 0.2 * (q() - 0.5), 1, 0)); some(5, 40, () => one(107 + q() * 10, 22.4 + q() * 5, 0.2 * (q() - 0.5), -1, 0)); some(4, 30, () => one(106.4 + q() * 3, 34 + q() * 12, -1, 0.3 * (q() - 0.5), 0)); some(5, 12, (i) => one(83.6 + 0.6 * q(), -55 - i * 2.2, -1, 0.3 * (q() - 0.5), 0));
    // (nobody is on the stripes: whoever wants to cross stands at the kerb and waits, while an hour goes by)
    some(9, 90, () => one(43 + q() * 11, -34 - q() * 5, 0.3 * (q() - 0.5), 1, 0)); some(9, 90, () => one(80 + q() * 8, -29 - q() * 5, 0.3 * (q() - 0.5), 1, 0)); some(8, 90, () => one(98 + q() * 9, 38 + q() * 5, -1, 0.3 * (q() - 0.5), 0));
    some(34, 260, (i) => { const [A, e] = [[LEFT, -1], [RIGHT, -1], [RIGHT, 1], [AHEAD, 1], [AHEAD, -1], [AHEAD, 1]][i % 6], [u, s, hu, hs] = off(A.T.at(18 + q() * 120), e > 0 ? A.left + 2 + q() * 9 : -A.right - 2 - q() * 9), f = q() < 0.5 ? 1 : -1; return one(u, s, hu * f, hs * f, 1); });
    folk = crowd(W, P, { seed, wear: 'office' }); } yield;
  inTheWet(W, [set, fleet, ...folk], B0 - 1, B1 + 1, { y: -KERB });
  return { at, RY, put, home, beam, hours: H };
}
