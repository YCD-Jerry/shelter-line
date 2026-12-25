// The crossing behind the police station, on the west side of Shinjuku, where all the lights hang on one round beam (roundbeam.js). One
// stands close under it with the head back: the beam sweeps across the whole picture, behind it are the tall ones, and between them a
// piece of sky. For whoever has never seen a city like it. Deep night, sunrise and noon pass over it while the picture is held.
// The houses are the real ones, each where it stands (real/west.js, from the government's survey); the nearest are drawn by hand.
//
//   place('city', T.CITY, ringKeys(T.CITY, 46), (W) => signals(W, T.CITY, T.BACK + 2, { ride: 1 }))
//     ride    1: what stands round it (`set`) goes along with the line, so that the picture is held however far the line runs; upright it
//             goes with the upright picture's own middle, two and a half metres further to the left. (0: it stands; whoever wants to move
//             it himself leaves this out and sets `set.position`. The beam hangs eleven metres from the lens: camera and set by the same metres)
//     hour    { N, O, U, L, G }: { value } each, how far the shops, the rooms, the far towers, the street lamps and the signs burn (day.js).
//             Left out, it is read off the sky, so that the keys of the light are enough. So is the rain: the road is wet at night and dries
//   Gives back { at(u, s), RY, set, home, beam, hours }      at: u metres along the street from the line's middle at b0, s to its right
//     set     everything but the ground and what stands on it: beam, towers, lamps, trees, the leaves in the picture's corners. Its own metres:
//             x to the LEFT of the line's middle at b0, y up, z ahead (the axes of LEVEL.still, engine/camera.js). home: where it stands at first
//   RINGHOURS            [[k, light, finish], ...], k 0..1 from deep night to noon, for ticks() (ch2/level/ticks.js); ringKeys(from, to): the same in
//             beats; RINGLIGHT: { night, dawn, day } one by one
//   ringView(k, tall)    { p, t, fov } in the metres of the set: from here the picture is right. k 0..1: how much of the shot is over; the head goes
//             back very slowly, so the picture sinks by a sixteenth of its height. The same said to the everyday camera (level.js VIEWS), from first
//             to last: { turn: 10.4, sky: 0.731, line: 0.867, far: 1.289, fov: 23, tall: -0.4, tallSky: 0.696, tallLine: 0.779, tallFar: 1.368, tallSide: 4.46 }
//             -> { turn: 11.6, sky: 0.781, line: 0.924, tall: 0.8, tallSky: 0.737, tallLine: 0.824 }      (for chapter 2, b0 32: the route has a say in it)
// Every tap changes the lights: green, red, green, and the wet road under them.
import * as THREE from 'three';
import { Kit, craft, mesh, held, once, METAL, GLAZE, PAINT } from 'models/core.js';
import * as M from 'models/plants.js';
import { skyUniforms } from '../engine/skies.js';
import { focusAt } from '../engine/camera.js';
import { rng, corners, posAt, K, PI, TAU, lerp, smooth, clamp } from './land.js';
import { arrow, manholes } from './tokyoparts.js';
import { crowd } from './folk.js';
import { way } from './way.js';
import { Skin, skinMat, sunRun, PANEL, PLAIN } from './cityskin.js';
import { highrise } from './highrise.js';
import { real } from './realcity.js';
import west from './real/west.js';
import { cocoon } from './landmarks.js';
import { ground, ROAD, SLABS, worn, paint, parked } from './streetside.js';
import { hedge, inShade } from './hedge.js';
import { heap } from 'models/broad.js';
import { likeness } from 'models/leaves.js';
import { damp } from './damp.js';
import { reflects } from '../engine/mirror.js';
import { Glows } from './rails.js';
import { country, Wood, BROAD } from './grove.js';
import { roundBeam, ringAt, RING } from './roundbeam.js';
import { light } from './lights.js';

const { sin, cos, max, min, abs, hypot, floor, tan } = Math, RAD = PI / 180, S2 = Math.SQRT1_2, LEAD = 3.5 /* how far before the line's middle the camera's focus lies, camera.js */, plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
// AHEAD, SIDE: the middle of the crossing, metres ahead of the line at b0 and to its right; KERB: how high a pavement
// NARROW: how far to the left the set stands in an upright picture, or the column of light would be out of it
const AHEAD = 30.5, SIDE = -10.5, KERB = 0.24, NARROW = 2.5;

// ---------------------------------------------------------------- where one looks from, and the three hours
const look = (left, up, back, yaw, pitch, fov) => ({ p: [left, up, -back], t: [left - 40 * sin(yaw * RAD), up + 40 * tan(pitch * RAD), 40 * cos(yaw * RAD) - back], fov });
export const ringView = (k = 0, tall = false) => tall ? look(2.4, 4.2, 29, 8, 18 + 3.4 * k, 79.2) : look(8, 3.9, 20, 17, 17 + 3.4 * k, 67);
// what of the set is seen at x, y of such a picture (0..1 from its upper left corner), d metres before the lens; aside: how far the set has stepped to the left
const seenAt = (v, aspect, aside = 0) => { const f = v.t.map((q, i) => q - v.p[i]), l = hypot(...f), [a, b, c] = f.map((q) => q / l), h = hypot(a, c), R = [-c / h, 0, a / h], U = [-a * b / h, h, -b * c / h], T = tan(v.fov / 2 * RAD); return (x, y, d) => { const X = (2 * x - 1) * T * aspect * d, Y = (1 - 2 * y) * T * d; return [0, 1, 2].map((i) => v.p[i] + [a, b, c][i] * d + R[i] * X + U[i] * Y - (i ? 0 : aside)); }; };
export const RINGVIEW = { wide: ringView(0), tall: ringView(0, true) };
const sun = (az, el, colour, k, line) => { const c = cos(el * RAD) * 40, a = cos(az * RAD) * c, r = sin(az * RAD) * c; return { colour, k, line, x: (a - r) * Math.SQRT1_2, z: (a + r) * Math.SQRT1_2, y: sin(el * RAD) * 40 }; };
const of = ([L, F], o, f, q) => [{ ...L, ...o, film: { ...L.film, ...f } }, { ...F, ...q }];
// (it rises ahead of us, goes over our heads and stands behind the left shoulder by day: the fronts of the tall ones are light, and the shade of the beam lies on the road)
export const RINGLIGHT = {
  night: of(light.cityNight, { sun: sun(-70, 34, 0x9fb0d0, 0.22, 2.4), sky: 0x4a5a70, ground: 0x30363e, hemi: 0.84, air: 0x24344a, fog: [140, 900], exposure: 1.05, bloom: 0.62, con: 1.08, sat: 1.0 }, { zen: 0x0d1424, mid: 0x182438, hor: 0x2e4258, lit: 0x5a6474, sh: 0x141c2a, star: 0.55, cum: 0.35, high: 0.35 }, { shade: [0.92, 0.98, 1.06], lift: 0.16, rimK: 0.5 }),
  dawn: of(light.cityDawn, { sun: sun(14, 5, 0xffc4a0, 2.4, 2.8), sky: 0x90a4d0, ground: 0x30323c, hemi: 0.62, air: 0x66709a, fog: [160, 1100], exposure: 1.02, bloom: 0.6, con: 1.1, sat: 1.04 }, { zen: 0x04182c, mid: 0x223c62, hor: 0xf4d6d2, squeeze: 0.56, lit: 0xe6c8c4, sh: 0x5a6890, sunC: 0xffcf9a, sunE: 0.03, disc: 0, flare: 0, star: 0.05, cum: 0.5, high: 0.12 }, { shade: [0.86, 0.94, 1.10], lift: 0.05, rim: [1, 0.80, 0.78], rimK: 0.25, air: 0.03, leak: 0 }),
  day: of(light.crossing, { sun: sun(-126, 40, 0xffe2b8, 6.1, 4.2), sky: 0xaabce0, ground: 0xa89c90, hemi: 0.88, air: 0xb8d0e6, fog: [220, 1500], bloom: 0.4, con: 1.14, sat: 1.08 }, { zen: 0x265a9c, mid: 0x68a0d2, hor: 0xc4daec, disc: 0, cum: 1, heapAt: 0, high: 0.12 }, {}),
};
export const RINGHOURS = [[0, ...RINGLIGHT.night], [0.30, ...RINGLIGHT.night], [0.52, ...RINGLIGHT.dawn], [0.66, ...RINGLIGHT.dawn], [1, ...RINGLIGHT.day]];
export const ringKeys = (from, to) => RINGHOURS.map(([k, ...light]) => [from + (to - from) * k, ...light]);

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

// how many metres of road there are to both sides of where the line goes, wide enough for the one who looks to stand on it too
const kerbs = (way) => { let lo = 0, hi = 0; for (const [, s] of way) { lo = min(lo, s); hi = max(hi, s); } return [max(26, 14.5 - lo), max(17, hi + 6.5)]; };

export function* signals(W, B0, B1, { seed = 23, hour = null, ride = 0 } = {}) {
  const r = rng(seed), RY = PI / 4, f0 = focusAt(B0, false, {}), home = { x: f0.x - LEAD * S2, z: f0.z - LEAD * S2 }, at = (u, s) => ({ x: home.x + (u - s) * S2, z: home.z + (u + s) * S2 }), put = (o, u, s, y = 0, ry = 0) => { const q = at(u, s); W.add(o, q.x, q.z, { y, ry: RY + ry }); return o; };
  const way_ = []; for (let b = B0 - 2 * K; b < B1 + K; b += 0.25 * K) { const p = posAt(b), x = p.x - home.x, z = p.z - home.z; way_.push([(x + z) * S2, (z - x) * S2]); } const A = -70, Z = max(...way_.map((q) => q[0])) + 95, [WL, WR] = kerbs(way_);
  // ---- the set: x left, z ahead. In it, C counts from the middle of the crossing
  const set = new THREE.Group(), hang = (o, u, s, y = 0, ry = 0) => { o.position.set(-s, y, u); o.rotation.y = ry; set.add(o); return o; }, C = { at: (u, s) => ({ x: -(s + SIDE), z: u + AHEAD }), RY: 0 }, inC = (o, u, s, y = 0, ry = 0) => hang(o, u + AHEAD, s + SIDE, y, ry), many = (o, L, opt) => W.many(o, L.map(([u, s, y, ry, k]) => [-s, y, u, ry, k]), opt).map((m) => { set.add(m); return m; }); set.name = 'the crossing'; W.add(set, home.x, home.z, { ry: RY });
  // ---- the hour
  const H = hour || held({ N: { value: 1 }, O: { value: 0.12 }, U: { value: 0.7 }, L: { value: 1 }, G: { value: 1 } }), climb = held({ value: 0 }), wet = held({ value: 1 }), dim = held({ value: 0.5 }), dusk = held({ value: 1.2 }), { skHor: low, skMid: high, skSunV: way0 } = skyUniforms();
  if (!hour) W.each(() => { const c = low.value, d = smooth(clamp(((c.r + c.g + c.b) / 3 - 0.07) / 0.36)); H.L.value = 1 - smooth(clamp(d * 1.8 - 0.4)); H.O.value = lerp(0.12, 0.010, d); H.U.value = lerp(0.8, 0.03, d); H.G.value = H.N.value = lerp(1, 0.1, d); });      // (how light the horizon is: the city goes by that too)
  W.each(() => { const c = high.value; wet.value = 1 - smooth(clamp(((c.r + c.g + c.b) / 3 - 0.09) / 0.09)); dusk.value = lerp(1.2, 3, wet.value); dim.value = lerp(0.12, 0.5, smooth(clamp((way0.value.y - 0.06) / 0.3))); });      // (rain fell at night and dries in the morning; a low sun does not get down between the houses)
  // ---- the tall ones first, for their shade
  const TALL = 0.86, shade = [], solid = (x, z, w, d, ry, h) => shade.push({ x, z, w, d, ry, h }), stand = [], tower = (T, k, u, s, ry, name) => { stand.push([k, u, s, ry, name]); solid(u, s, T.w, T.d, ry, T.H); return T; }, red = [];
  { const k = new Skin(), T = nomura(k, TALL); tower(T, k, 60.3, -66.2, PI, 'the tower on the left'); red.push([42, -40, T.H], [42, -92, T.H]); } yield;
  { const k = new Skin(), T = center(k, TALL); tower(T, k, 117, 66, 2.053, 'the tower in the middle'); red.push([79, 62.5, T.H + 1], [134, 33, T.H + 1], [99, 98, T.H + 1]); } yield;
  { const k = new Skin(), T = skirt(k, TALL); tower(T, k, 136.5, -57.5, PI, 'the tower with the pale ends'); red.push([121, -30, T.H + 1], [121, -84, T.H + 1]); } yield;
  { const k = new Skin(), T = black(k, TALL); tower(T, k, -44, 100, 2.11, 'the black tower'); } yield;
  solid(247.6, 32, 28, 28, 0, 200 * TALL); solid(258, -45, 60, 44, 0.4, 124 * TALL);
  const R = sunRun(shade.map((b) => { const q = C.at(b.x, b.z), w = at(q.z, -q.x); return { ...b, x: w.x, z: w.z, ry: RY + b.ry }; }), W.sun), skin = skinMat(R, { night: H.N, on: H.O, climb, warm: 0.72, under: 0.9, ride: true, name: 'the crossing' }); for (const [k, u, s, ry, name] of stand) inC(k.mesh(name, skin), u, s, KERB, ry); yield;
  { const far = { lit: H.O, air: 0.22 }, tall = (o) => { o.scale.y = TALL; return o; }; inC(tall(cocoon(far)), 247.6, 31.9, 0, PI); } red.push([246, 32, 205 * TALL]); yield;
  // the rest of the west side as it is, and what lies beyond the station
  { const o = real(W, west, C, { but: [93, 127, '損保ジャパン本社ビル', 'モード学園コクーンタワー', '新宿三井ビル'], keep: (b) => b.u > -46 && !(abs(b.s) < 34 && b.u < 120) && hypot(b.u, b.s) > RING.R + 14 && (b.u > 110 || b.h > 30 || b.i === 103 || b.i > 188), lit: 0.55, on: H.U, air: 0.55, ride: true, paint: { 103: 0xa8917c }, name: 'west Shinjuku' }); set.add(o.group); o.group.scale.y = TALL; } yield;
  // ---- the beam. Its four posts stand in a square; the first of them goes up on the right of the picture, a column of light
  const steel = skinMat(R, { night: H.L, under: 0.95, ride: true, name: 'round beam' }), POST = 0.53, beam = roundBeam({ L: H.L, skin: steel, posts: [0, 1, 2, 3].map((i) => POST + i * PI / 2),
    heads: [[0, PI], [0.36, PI, 0, 1], [PI - 0.42, PI], [PI + 0.30, PI], [0.40, 0], [-0.62, 0], [1.16, -PI / 2, 1], [1.42, PI / 2, 1], [-1.2, -PI / 2, 1], [-1.46, PI / 2, 1]], signs: [[0.078, 'ways'], [0.170, 'koshu'], [0.27, 'here'], [PI - 0.2, 'here', -1], [PI + 0.25, 'street', -1]] }); inC(beam.group, 0, 0); yield;
  // ---- the lamps of the avenue, trees at the feet of the towers, and one so near that its crown hangs into the corner of the picture
  const LEAF = [[0x27452a, 0x1f3b26, 0x335430, 0x40633a], [0x24402b, 0x1d3627, 0x2e4e30, 0x3b5d38], [0x2d4b29, 0x243f25, 0x3a592f, 0x476a38]], lamps = []; for (let u = 52; u < 260; u += 27) for (const e of [-1, 1]) lamps.push([u + (e > 0 ? 9 : 0), SIDE + e * 26]); for (const m of many(twin(), lamps.map(([u, s]) => [u, s, 0, 0]), { shadow: false })) m.name = 'lamp of the avenue';
  // leaves that hang into the picture's corners (real ones, broad.js), others for the upright picture than for the wide one
  const GREEN = [0x3f5a45, 0x32493a, 0x4e6a4c, 0x647e58], LEAVES = { ...likeness(GREEN), size: 0.95, all: true, near: 60 }, frame = [new THREE.Group(), new THREE.Group()], corner = (n, leaves) => { const q = inShade(leaves, { sun: dim, sky: dusk }); q.traverse((m) => { m.castShadow = false; }); q.name = 'leaves in the corner'; frame[n].add(q); }; for (const f of frame) set.add(f);
  // (they are set out by where they are seen: x and y of the picture, 0..1, d metres before the lens; a little beyond its edge too, for wider screens)
  { const wide = seenAt(ringView(0.5), 16 / 9), tall = seenAt(ringView(0.5, true), 0.462, NARROW), mass = (at, edge, y0, y1, x1, n, R, d) => { const L = []; for (let i = 0; i < n; i++) { let q = null, far = -1; for (let j = 0; j < 14; j++) { const y = lerp(y0, y1, r()), e = edge(y), x = lerp(e, x1, r() ** 1.5), l = L.reduce((v, p) => min(v, hypot((p[0] - x) * 1.8, p[1] - y)), 9); if (e < x1 && l > far) { far = l; q = [x, y, x - e]; } } if (q) L.push(q); } return L.map(([x, y, i]) => [...at(x, y, d + r() * 1.8), R * (0.66 + 0.6 * r()) * (i < 0.025 ? 0.74 : 1)]); };
    corner(0, heap(mass(wide, (y) => 0.905 + 0.05 * sin(y * 19 + 0.6) ** 2 + 0.34 * abs(y - 0.28) ** 1.7, -0.02, 0.62, 1.12, 54, 0.40, 9.6), { seed: 3, ...LEAVES }));
    corner(0, heap(mass(wide, (y) => 0.80 + 0.9 * (1 - y) + 0.02 * sin(y * 60), 0.89, 1.04, 1.12, 22, 0.34, 8.2), { seed: 7, ...LEAVES }));
    const T = (x, y, d) => tall(x, y, d); { const q = rng(5), near = (v) => v + (q() - 0.5) * 0.5, L = [[T(-0.10, 0.00, 10), T(0.46, 0.02, 10.4), 0.80, 0.24, 9], [T(-0.10, 0.07, 10), T(0.36, 0.115, 10.2), 0.80, 0.24, 9], [T(-0.10, 0.13, 10), T(0.25, 0.165, 10), 0.72, 0.24, 7]];
      corner(1, heap(L.flatMap(([a, b, R0, R1, n]) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [near(lerp(a[0], b[0], t)), near(lerp(a[1], b[1], t)), lerp(a[2], b[2], t), lerp(R0, R1, t) * (0.8 + 0.4 * q())]; })), { seed: 5, ...LEAVES })); }
    corner(1, heap(mass((x, y, d) => T(1 - (1 - x) * 2.2, y, d), (y) => 0.905 + 0.30 * (1 - y), 0.86, 1.03, 1.03, 14, 0.32, 8.4), { seed: 8, ...LEAVES })); }
  W.before((r, cam) => { const up = cam.aspect < 1; frame[0].visible = !up; frame[1].visible = up; beam.upright(up); }); yield;
  { const air = country(W, { clear: 40, reach: 460, most: 0.5, floor: -6, mist: 0 }), wood = new Wood(90, 24), D = [0x3f5c3a, 0x35523a, 0x4c6a3c, 0x2f4a36, 0x58743f]; for (let i = 0; i < 300; i++) { const u = 62 + r() * 330, e = r() < 0.5 ? -1 : 1, s = SIDE + e * (36 + r() ** 1.5 * 70), h = 9 + r() * 7; wood.add(BROAD + floor(r() * 5), -s, -0.6, u, h, D[floor(r() * 5)], { seed: r() }); }
    const q = rng(seed + 31); for (let i = 0; i < 90; i++) { const u = -34 + q() * 98, e = q() < 0.72 ? 1 : -1, s = SIDE + e * (66 + q() ** 1.3 * 44), h = 8 + q() * 6; wood.add(BROAD + floor(q() * 5), -s, -0.4, u, h, D[floor(q() * 5)], { seed: q() }); } set.add(wood.group(air, { name: 'trees at their feet' })); } yield;
  // ---- the lights that glow by themselves: red ones on the roofs, the lamps, the cars far down the avenue
  const glow = new Glows(W, 260), halos = beam.halos.map((h) => ({ ...h, z: h.z + AHEAD, x: h.x - SIDE, f: glow.next() })), reds = red.map(([u, s, y]) => ({ ...C.at(u, s), y, f: glow.next() })), tops = lamps.flatMap(([u, s]) => [-2.7, 2.7].map((d) => ({ x: -s + d, y: 14.1, z: u, f: glow.next() }))); set.add(glow.mesh);
  const flow = []; for (let i = 0; i < 26; i++) flow.push({ e: i % 2, lane: 3 + floor(r() * 3) * 3.4, at: r(), v: 9 + r() * 5, f: [glow.next(), glow.next()] });
  W.each((b, dt, t) => { beam.update(); climb.value = 0.36 * H.L.value; const l = H.L.value; for (const h of halos) h.f(h.x, h.y, h.z, h.size, h.colour, h.k()); for (const q of reds) q.f(q.x, q.y, q.z, 3.6, 0xff2a20, 0.9 * l); for (const q of tops) q.f(q.x, q.y, q.z, 3.4, 0xffd9a0, 0.75 * l);
    for (const q of flow) { const k = (q.at + t * q.v / 260) % 1, z = q.e ? 360 - k * 260 : 100 + k * 260, x = -SIDE + (q.e ? -1 : 1) * q.lane, on = l * smooth(clamp(k * 8)) * smooth(clamp((1 - k) * 8)); for (const i of [0, 1]) q.f[i](x + (i ? 0.8 : -0.8), 1.4, z, q.e ? 2.4 : 1.7, q.e ? 0xfff0d4 : 0xff3020, (q.e ? 1.5 : 1.0) * on); } });
  // ---- what the lamps under the beam, and its two nearest lights, throw on the road; all of it goes along with the set
  const spots = beam.lamps.map(([x, z]) => ({ x: x - SIDE, z: z + AHEAD, k: 0.62, l: W.lamp(0, 0, { colour: 0xffa860, reach: 9.5, k: 1, on: true }) })), sign = beam.near.map(([x, z]) => ({ x: x - SIDE, z: z + AHEAD, k: 0.9, l: W.lamp(0, 0, { colour: 0xffffff, reach: 11, k: 1, on: true }), of: true }));
  W.each(() => { const dx = set.position.x, dz = set.position.z; for (const q of [...spots, ...sign]) { q.l.x = dx + (q.x + q.z) * S2; q.l.z = dz + (q.z - q.x) * S2; q.l.k = q.k * H.L.value; if (q.of) q.l.colour.copy(beam.colour()); } });
  // ---- the ground: a wide avenue of tar, its kerbs straight, granite slabs behind them
  const lay = ground({ sm: R }), flat = (w, d, u, s, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, u, s, y); }, mid_ = (A + Z) / 2, long = Z - A, ZEBRA = 23, EACH = 58, zebra = (u, m = 0) => abs(((u - ZEBRA) % EACH + EACH * 1.5) % EACH - EACH / 2) < 4 + m; flat(700, long + 500, mid_ + 90, 0, 0, damp(lay(ROAD, { colour: 0x686a70, name: 'beam road' }), wet), 'street'); { const lit = way(W, B0, B1, { kind: 'city', y: 0.03, glow: 0.26 }); W.each(() => { for (const o of lit) o.material.emissiveIntensity = 0.26 * max(H.L.value, H.N.value); }); }   // (on a wet road at night the yellow line would be as dark as the road: it has a little light of its own until morning)
  { const slabs = lay(SLABS, { colour: 0xa39fa4, name: 'beam slabs' }), k = new Kit(8); for (const [e, w] of [[-1, WL], [1, WR]]) { flat(60, long, mid_, e * (w + 30.4), KERB, slabs, 'pavement'); k.add(plain(0.42, KERB + 0.04, long), 0xb9b4b2, PAINT, -e * (w + 0.2), (KERB + 0.04) / 2, 0); } const o = craft(k.geo(0)); o.name = 'kerbs'; put(o, mid_, 0); } yield;
  { const S = [], bar = (u, s, w, d) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY]); }, n = Math.round((WL + WR) / 6.6), lane = (WL + WR) / n; for (let u = ZEBRA; u < Z + 100; u += EACH) { for (let s = -WL + 1.2; s < WR - 0.6; s += 1.75) bar(u, s, 0.88, 7); bar(u - 7.5, -WL / 2 + WR / 2 - (WL + WR) / 4, (WL + WR) / 2 - 1.4, 0.75); }
    for (let i = 1; i < n; i++) for (let u = A; u < Z + 160; u += 10) if (!zebra(u, 5.4)) bar(u, -WL + lane * i, 0.24, 5.6); for (let u = ZEBRA - 26; u < Z; u += EACH) for (let i = 0; i < n >> 1; i++) arrow(S, at, RY, u, -WL + lane * (i + 0.5), true); W.add(paint(S, worn(R)), 0, 0, { y: 0.024 }); W.add(manholes(at, RY, r, -30, Z - 60, () => 6), 0, 0, { y: 0.022 }); } yield;
  // hedges between road and pavement, open where one crosses; street trees behind them
  { const T = [[], [], []]; for (const [e, w] of [[-1, WL], [1, WR]]) { for (let u = ZEBRA - EACH; u < Z; u += EACH) { const a = max(A, u + 5.5), b = min(Z, u + EACH - 5.5), P = [at(a, e * (w + 1.7)), at(b, e * (w + 1.7))].map((q) => [q.x, q.z]); if (b - a > 3) { const o = inShade(hedge(P, { h: 1.7, w: 1.7, seed: 3 + floor(u) + e, name: 'hedge of the avenue' }), { sun: dim }); o.receiveShadow = true; W.add(o, 0, 0, { y: KERB }); } } for (let u = A + 6; u < Z; u += 14.5) if (!zebra(u, 3)) T[floor(r() * 3)].push([u + r() * 2, e * (w + 7.4), r() * TAU, 1.05 + r() * 0.3]); for (let u = A + 30; u < Z + 20; u += 9) T[floor(r() * 3)].push([u + r() * 6, e * (w + 21 + r() * 16), r() * TAU, 1.25 + r() * 0.5]); }
    [2, 4, 5].forEach((n, j) => T[j].length && W.many(inShade(M.makeTree({ style: 'wild', far: true, seed: n, height: 7.4, leaves: LEAF[j] }), { sun: dim }), T[j].map(([u, s, ry, k]) => { const q = at(u, s); return [q.x, KERB, q.z, ry, k]; }))); } yield;
  // ---- cars that wait or have stopped, none of them between the line and whoever looks; who is out at this hour
  { const stop = parked(W, { at, RY }, skin), open = (u, s) => !way_.some(([a, b]) => abs(u - a) < 26 && s - b > -15 && s - b < 6), n = Math.round((WL + WR) / 6.6), lane = (WL + WR) / n; let i = 0; for (let u = -20; u < Z - 6; u += 11.5) for (let j = 0; j < n; j++) { const s = -WL + lane * (j + 0.5), on = s < SIDE + 4, w = u + r() * 3; if (r() < 0.34 && !zebra(w, 6.5) && open(w, s) && i < 16) if (stop(w, s, on ? 0 : PI, floor(r() * 8))) i++; } } yield;
  // (the beam goes along with the line and its posts with it: nobody stands where one of them comes by)
  const track = []; { const f = {}; for (let b = B0; b < B1; b += 0.2 * K) { focusAt(b, false, f); for (let i = 0; i < 4; i++) { const [x, z] = ringAt(POST + i * PI / 2, RING.POST), a = x - SIDE, c = z + AHEAD; track.push([home.x + (f.x - f0.x) * ride + (a + c) * S2, home.z + (f.z - f0.z) * ride + (c - a) * S2]); } } } const struck = (q) => track.some(([x, z]) => hypot(x - q.x, z - q.z) < 2);
  { const P = []; for (let i = 0; i < 46; i++) { const e = r() < 0.5 ? -1 : 1, u = -10 + r() * (Z - 40), q = at(u, e * ((e < 0 ? WL : WR) + 3.6 + r() * 3)), go = r() < 0.72 ? 1 : 0; if (struck(q) || P.some((f) => hypot(f[0] - q.x, f[1] - q.z) < 1.5)) continue; P.push([q.x, q.z, RY + (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 0.4, go, 0.86]); } crowd(W, P, { seed, y: KERB, wear: 'office' });
    // over the crossings, but never so that one of them walks by between the line and whoever looks: the camera comes twenty metres behind the line and eight to its left, and each walks up and down nineteen metres
    const q = rng(seed + 9), X = [], before = (u, s) => way_.some(([a, b]) => { const d = u - a + 20.2; return d > 1 && d < 17 && abs(s - b + 7.5) - 9.4 < d * 1.02 + 1.5; }); for (let i = 0; i < 400 && X.length < 16; i++) { const u = ZEBRA + EACH * floor(q() * 2) + (q() - 0.5) * 5.6, s = lerp(1.5 - WL, WR - 1.5, q()), p = at(u, s), e = q() < 0.5 ? 1 : -1; if (struck(p) || before(u, s) || X.some((f) => hypot(f[0] - p.x, f[1] - p.z) < 1.7)) continue; X.push([p.x, p.z, RY + e * PI / 2, 1, 0.86]); } crowd(W, X, { seed: seed + 9, y: 0.02, wear: 'office' });
    const Q = []; for (let i = 0; i < 60 && Q.length < 16; i++) { const e = i % 2 ? 1 : -1, u = ZEBRA + EACH * (i >> 1 & 1) + (q() - 0.5) * 8, p = at(u, e * ((e < 0 ? WL : WR) + 1.5 + q() * 2.2)); if (struck(p) || Q.some((f) => hypot(f[0] - p.x, f[1] - p.z) < 1.5)) continue; Q.push([p.x, p.z, RY + e * PI / 2 + (q() - 0.5) * 0.5, 0, 0.86]); } crowd(W, Q, { seed: seed + 11, y: KERB, wear: 'office' }); } yield;      // (and some who wait for their light)
  { const seen = [set]; reflects(W, seen, B0 - 1, B1 + 1); W.each(() => { seen.length = 0; if (wet.value > 0.01) seen.push(set); }); }
  // ---- every tap changes the lights
  const go = held({ n: 0 }); W.each(() => beam.show(go.n % 2 ? 2 : 0)); let n = 0; for (const q of corners(B0 + 0.3 * K, B1)) { const to = ++n; W.onTap(q.beat, () => { go.n = to; }); }
  // ---- the set goes along; its shade with it
  // (an upright picture is built round another point than a wide one, camera.js: the set goes with the one that is being taken, or it would sway in it)
  const f1 = {}, F = [f0, focusAt(B0, true, {})], A0 = R.smA.value.map((v) => v.clone()); if (ride) W.each((b) => { const t = typeof innerHeight === 'number' && innerHeight > innerWidth ? 1 : 0; focusAt(max(b, B0), !!t, f1); set.position.set(home.x + (f1.x - F[t].x) * ride + t * NARROW * S2, 0, home.z + (f1.z - F[t].z) * ride - t * NARROW * S2); });
  W.before(() => { R.turn(); const dx = set.position.x - home.x, dz = set.position.z - home.z; R.smA.value.forEach((v, i) => { v.x = A0[i].x + dx; v.y = A0[i].y + dz; }); });
  return { at, RY, set, home, beam, hours: H };
}
