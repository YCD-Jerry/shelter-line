// The crossing behind the police station, on the west side of Shinjuku, where all the lights hang on one round beam (roundbeam.js). The line walks through it: along the pavement of the near
// corner, over the zebra of the arm on the left, on under the beam through the middle, and out over the far zebra; the lamps draw near, pass overhead, and stand in a circle all round.
// Everything stands where it stands. For whoever has never seen a city like it. Deep night, sunrise and noon pass over it on the way.
//
// After the real one, 1.9 times life size like all that is near the line: the plots, their kerbs and the houses are the government's survey (real/west-ground.js, real/west.js), the beam, the
// paint on the road and the trees were measured on its photograph from the air; the nearest towers are drawn by hand. The pavements lie at height 0, the road a kerb lower, and where the line
// crosses it the road rises to it, as at a level zebra.
//
//   place('city', T.CITY, ringKeys(T.CITY + 1, 47.5), (W) => signals(W, T.CITY, T.BACK + 2, { change: 36.3 }))
//     change  at this beat the lights change, once for the whole crossing: ours go from green to red, the others stay red, and from then on only those on foot go. Nothing that is tapped
//             changes a light, and what the lamps throw on the road never changes but with the hour
//     hour    { N, O, U, L, G }: { value } each, how far the shops, the rooms, the far towers, the street lamps and the signs burn (day.js).
//             Left out, it is read off the sky, so that the keys of the light are enough. So is the rain: the road is wet at night and dries
//   Gives back { at(u, s), RY, put(o, u, s, y, ry), home, beam, hours }      u: metres along the street from the line's middle at b0, s to its right; ry 0 looks along u
//   RINGHOURS            [[k, light, finish], ...], k 0..1 from deep night to noon; ringKeys(from, to): the same in beats; RINGLIGHT: { night, dawn, day } one by one
import * as THREE from 'three';
import { Kit, craft, mesh, held, once, METAL, GLAZE, PAINT } from 'models/core.js';
import { skyUniforms } from '../engine/skies.js';
import { focusAt } from '../engine/camera.js';
import { groundMat } from '../engine/ground.js';
import { rng, posAt, K, PI, TAU, lerp, smooth, clamp } from './land.js';
import { arrow, manholes } from './tokyoparts.js';
import { crowd } from './folk.js';
import { way } from './way.js';
import { Skin, skinMat, shaded, sunRun, PANEL, PLAIN, OFFICE } from './cityskin.js';
import { highrise } from './highrise.js';
import { real } from './realcity.js';
import west from './real/west.js';
import { land, isles, RING as REAL } from './real/west-ground.js';
import { track, off, turn, plate, kerbs, Marks, Pools, LIT } from './crossroads.js';
import { cocoon } from './landmarks.js';
import { ROAD, SLABS, worn, paint, zelkovas, eyeAt } from './streetside.js';
import { hedge, inShade } from './hedge.js';
import { damp, Strokes, inTheWet } from './damp.js';
import { Glows, farCar } from './rails.js';
import { car, guard } from './streetkit.js';
import { cityBus } from './citybus.js';
import { walkLight, busStop, strolls } from './kerbside.js';
import { country, Wood, BROAD } from './grove.js';
import { roundBeam, ringAt, RING } from './roundbeam.js';
import { light } from './lights.js';

const { sin, cos, max, min, abs, hypot, floor, round, ceil } = Math, RAD = PI / 180, S2 = Math.SQRT1_2, LEAD = 3.5 /* how far before the line's middle the camera's focus lies, camera.js */, plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
// M: a metre of the survey here; E: where a spot of the survey lies before the line's middle at b0; KERB: how much lower the road lies than the pavements; TALL: how much of their height the houses keep
const M = 1.9, E = ([u, s]) => [72.5 + M * u, M * s - 4], KERB = 0.24, TALL = 0.86;

// ---------------------------------------------------------------- the three hours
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

// how far it is to the nearest piece of the line's way (L: [[u, s], ...])
const nearTo = (L) => (u, s) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], x = L[i][0] - a, y = L[i][1] - b, t = clamp(((u - a) * x + (s - b) * y) / (x * x + y * y || 1)); d = min(d, hypot(u - a - x * t, s - b - y * t)); } return d; };
// a line of numbers: every `step` from a to b, before and after them some that lie far apart
const ruler = (a, b, step, more) => [...more.filter((v) => v < a), ...Array.from({ length: ceil((b - a) / step) + 1 }, (_, i) => a + i * step), ...more.filter((v) => v > b + step)];
function carpet(at, U, S, high) { const P = [], I = [], n = S.length; U.forEach((u, i) => S.forEach((s, j) => { const q = at(u, s), c = i * n + j; P.push(q.x, high(u, s), q.z); if (i && j) I.push(c - n - 1, c, c - 1, c - n - 1, c - n, c); })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g; }
// the round hall in the garden at the foot of the tower in the middle: glass between ribs, a flat cone of copper gone green over it
const hall = (skin) => { const g = new THREE.Group(), k = new Skin(), R = 25, n = 36, H = 15, w = 2 * R * Math.tan(PI / n); k.dirt = 0.4; for (let i = 0; i < n; i++) { k.on(i / n * TAU, R); k.box(0, 0, -0.5, w, 1.2, 0.5, 0x8d8379, PANEL); k.pane(0, 1.2, -0.4, w - 0.5, H - 4, OFFICE, 3 + (i >> 2)); k.box(0, H - 2.8, -0.5, w, 2.8, 0.7, 0xb5aa9c, PANEL); k.box(w / 2, 0, -0.5, 0.55, H, 1.2, 0x9b9083, PANEL); } g.add(k.mesh('the round hall', skin));
  const q = new Kit(3); q.add(new THREE.CylinderGeometry(R + 1.6, R + 1.6, 0.6, 72), 0x8aa79b, PAINT, 0, H + 0.3, 0); q.add(new THREE.ConeGeometry(R + 1.5, 8.5, 72), 0x9dbbae, PAINT, 0, H + 4.8, 0); for (let i = 0; i < 48; i++) q.add(plain(0.12, 0.14, hypot(R + 1.5, 8.5)), 0x86a598, PAINT, sin(i / 48 * TAU) * (R + 1.5) / 2, H + 4.9, cos(i / 48 * TAU) * (R + 1.5) / 2, { ry: i / 48 * TAU, rx: Math.atan2(8.5, R + 1.5) }); g.add(craft(q.geo(0))); g.name = 'the round hall'; return g; };

export function* signals(W, B0, B1, { seed = 23, hour = null, change = B0 + 4.3 } = {}) {
  const r = rng(seed), RY = PI / 4, f0 = focusAt(B0, false, {}), home = { x: f0.x - LEAD * S2, z: f0.z - LEAD * S2 }, at = (u, s) => ({ x: home.x + (u - s) * S2, z: home.z + (u + s) * S2 }), put = (o, u, s, y = 0, ry = 0, solid = false) => { const q = at(u, s); W.add(o, q.x, q.z, { y, ry: RY + ry, solid }); return o; };
  const L = []; for (let b = B0 - 3 * K; b < B1 + 2 * K; b += 0.25 * K) { const p = posAt(b), x = p.x - home.x, z = p.z - home.z; L.push([(x + z) * S2, (z - x) * S2]); } const near = nearTo(L), high = (u, s) => lerp(-0.015, -KERB, smooth(clamp((near(u, s) - 4.2) / 5.5)));
  // may something so wide and so high stand here? Off the way, not between the line and whoever looks, not big before the lens
  const free = (u, s, w, h, low = 0) => { const q = at(u, s); return near(u, s) > w + 2.4 && W.clear(q.x, q.z, { hw: w, H: h, low }); };
  // ---- what stands far above the street: in it x counts to the left, z ahead (home is its 0)
  const set = new THREE.Group(), hang = (o, u, s, y = 0, ry = 0) => { o.position.set(-s, y, u); o.rotation.y = ry; set.add(o); return o; }, inSet = { at: (u, s) => { const [a, b] = E([0, 0]); return { x: -(b + s), z: a + u }; }, RY: 0 }; set.name = 'the crossing'; W.add(set, home.x, home.z, { ry: RY });
  // ---- the hour
  const H = hour || held({ N: { value: 1 }, O: { value: 0.12 }, U: { value: 0.7 }, L: { value: 1 }, G: { value: 1 } }), climb = held({ value: 0 }), wet = held({ value: 1 }), dim = held({ value: 0.5 }), dusk = held({ value: 1.2 }), onRoad = held({ value: 1 }), onSlabs = held({ value: 1 }), { skHor: low, skMid: over, skSunV: way0 } = skyUniforms();
  if (!hour) W.each(() => { const c = low.value, d = smooth(clamp(((c.r + c.g + c.b) / 3 - 0.07) / 0.36)); H.L.value = 1 - smooth(clamp(d * 1.8 - 0.4)); H.O.value = lerp(0.12, 0.010, d); H.U.value = lerp(0.8, 0.03, d); H.G.value = H.N.value = lerp(1, 0.1, d); });      // (how light the horizon is: the city goes by that too)
  W.each(() => { const c = over.value; wet.value = 1 - smooth(clamp(((c.r + c.g + c.b) / 3 - 0.09) / 0.09)); dusk.value = lerp(1.2, 3, wet.value); dim.value = lerp(0.12, 0.62, smooth(clamp((way0.value.y - 0.06) / 0.3))); climb.value = 0.36 * H.L.value; onRoad.value = 4.6 * H.L.value; onSlabs.value = 3.4 * H.L.value; });      // (rain fell at night and dries in the morning; a low sun does not get down between the houses)
  // ---- the tall ones first, for their shade
  const shade = [], stand = [], red = [], tower = (T, k, p, ry, name, tops) => { const [u, s] = E(p), q = at(u, s); stand.push([k, u, s, ry, name]); shade.push({ x: q.x, z: q.z, w: T.w * M, d: T.d * M, ry: RY + ry, h: T.H * M }); for (const [a, b] of tops) red.push([...E([a, b]), (T.H + 1) * M]); };
  { const k = new Skin(); tower(nomura(k, TALL), k, [60.3, -66.2], PI, 'the tower on the left', [[42, -40], [42, -92]]); } yield; { const k = new Skin(); tower(center(k, TALL), k, [117, 66], 2.053, 'the tower in the middle', [[79, 62.5], [134, 33], [99, 98]]); } yield;
  { const k = new Skin(); tower(skirt(k, TALL), k, [136.5, -57.5], PI, 'the tower with the pale ends', [[121, -30], [121, -84]]); } yield; { const k = new Skin(); tower(black(k, TALL), k, [-44, 100], 2.11, 'the black tower', []); } yield;
  for (const [p, w, d, ry, h] of [[[247.6, 32], 28, 28, 0, 200], [[258, -45], 60, 44, 0.4, 124]]) { const q = at(...E(p)); shade.push({ x: q.x, z: q.z, w: w * M, d: d * M, ry: RY + ry, h: h * TALL * M }); }
  const R = sunRun(shade, W.sun), skin = skinMat(R, { night: H.N, on: H.O, climb, warm: 0.72, under: 0.9, name: 'the crossing' }); W.before(() => R.turn()); for (const [k, u, s, ry, name] of stand) { const o = k.mesh(name, skin); o.scale.setScalar(M); hang(o, u, s, 0, ry); } yield;
  { const o = cocoon({ lit: H.O, air: 0.22 }), [u, s] = E([247.6, 31.9]); o.scale.set(M, M * TALL, M); hang(o, u, s, 0, PI); red.push([u, s, 205 * TALL * M]); } yield;
  // the rest of the west side as it is, and what lies beyond the station
  { const o = real(W, west, inSet, { k: M, high: TALL, but: [93, 99, 100, 101, 103, 107, 110, 125, 126, 127, 192, '損保ジャパン本社ビル', 'モード学園コクーンタワー', '新宿三井ビル'], keep: (b) => hypot(b.u, b.s) < 420 && near(...E([b.u, b.s])) > 34, lit: 0.55, on: H.U, air: 0.55, name: 'west Shinjuku' }); set.add(o.group); } yield;
  { const o = hall(skin); hang(o, ...E([60, 36.1])); for (const [u, s] of [[50, -17.5], [73, -18]]) { const k = new Kit(4), [a, b] = E([u, s]); k.add(plain(12, 0.34, 19), 0xa9bcb8, GLAZE, 0, 7.4, 0); for (const x of [-6, 0, 6]) k.add(plain(0.24, 0.42, 19), 0x6c7476, METAL, x, 7.1, 0); for (const z of [-9.4, -3.1, 3.1, 9.4]) { k.add(plain(12.2, 0.3, 0.2), 0x6c7476, METAL, 0, 7.15, z); for (const x of [-5, 5]) k.add(plain(0.34, 7.1, 0.34), 0x7d8587, METAL, x, 3.55, z); } const q = craft(k.geo(0)); q.name = 'glass roof before the tower'; hang(q, a, b); } } yield;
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
  const posts = [], tops = []; for (const [{ T, left, right }, from, till] of [[AHEAD, 24, 260], [LEFT, 34, 200], [RIGHT, 30, 210], [NEAR, 46, 170]]) for (let d = from, i = 0; d < min(T.L - 4, till); d += 15, i++) { const e = i % 2 ? 1 : -1, p = off(T.at(d), e > 0 ? left + 1.6 : -right - 1.6), [u, s, hu, hs] = p; if (!free(u, s, 0.4, 14.4)) continue; const q = at(u, s); posts.push([q.x, 0, q.z, RY + turn(hu, hs)]); const [a, b] = off(p, -e * 2.7), t = at(a, b); pools.add(a, b, 13, 0xffd2a0, 0.8); tops.push({ ...t, f: glow.next(), g: tops.length < 26 ? strokes.next() : null }); }
  for (const m of W.many(twin(), posts, { shadow: false })) m.name = 'lamp of the avenue'; pools.done(); const reds = red.map(([u, s, y]) => ({ ...at(u, s), y, f: glow.next() })); yield;

  // ---- the ground: tar that is wet by night, plots of pale slabs a kerb higher, green islands down the middle of the wide arms
  const lay = (p, colour, name, k, base = 1) => shaded(groundMat(p + LIT, { colour, name: 'beam ' + name, ...pools.lit(k, base) }), R), flat = (g, m, name) => { const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); return o; };
  flat(carpet(at, ruler(-60, 200, 1.6, [-500, -220, -100, 260, 420, 900]), ruler(-60, 62, 1.6, [-700, -260, -110, 110, 260, 900]), high), damp(lay(ROAD, 0x686a70, 'road', onRoad), wet), 'street'); yield;
  { const slabs = lay(SLABS, 0xaaa19f, 'slabs', onSlabs), green = lay('c *= 0.72 + 0.5 * gN(p * 1.3);', 0x4c5a40, 'islands', onSlabs), k = new Kit(8), plot = (q) => { const P = []; for (let i = 0; i < q.length; i += 2) P.push(E([q[i] / 2, q[i + 1] / 2])); return P; }, short = (P) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], n = near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 60 ? ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2) : 1; return Array.from({ length: n }, (_, j) => [lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); });
    for (const P of land) { const Q = P.map(plot); flat(plate(at, Q), slabs, 'pavement'); for (const q of Q) kerbs(k, short(q), { w: 0.42, h: KERB + 0.04, colour: 0xb9b4b2, y: -KERB, keep: (u, s) => near(u, s) > 3.4 && hypot(u - 70, s - 13) < 260 }); }
    for (const P of isles) { const q = plot(P[0]); flat(plate(at, [q], -0.06), green, 'island'); kerbs(k, short(q), { w: 0.34, h: KERB, colour: 0xb9b4b2, y: -KERB }); } const o = craft(k.geo(0)); o.name = 'kerbs'; put(o, 0, 0); } yield;
  { const lit = way(W, B0, B1, { kind: 'city', y: 0.03, glow: 0.26 }); W.each(() => { for (const o of lit) o.material.emissiveIntensity = 0.26 * max(H.L.value, H.N.value); }); }   // (on a wet road at night the yellow line would be as dark as the road: it has a little light of its own until morning)
  // the paint: four zebras, where to stop, the lanes
  { const P = new Marks(at, (u, s) => high(u, s) + 0.035), stop = ({ T }, d, a, b) => { const [u, s, hu, hs] = off(T.at(d), -(a + b) / 2); P.bar(u, s, b - a, 0.85, hu, hs); }, lanes = ({ T }, list, from) => { for (const [o, dash] of list) P.along(T, o, dash ? { from, dash: 5.7, gap: 5.7 } : { from, dash: 6, gap: 0, w: 0.28 }); };
    P.zebra(E([-19.2, -9.05]), E([10.6, -9.05]), 14.4); P.zebra(E([19.45, -4.4]), E([19.45, 11.8]), 11.4); P.zebra(E([16.9, 20.8]), E([-5.2, 28.8]), 13); P.zebra(E([-23.4, 2.0]), E([-14.2, 22.2]), 10.6);
    stop(AHEAD, 20.6, 0.6, 15.6); stop(LEFT, 4.4, 0.6, 17.6); stop(RIGHT, 27.5, 1.4, 23); stop(NEAR, 11.6, 0.6, 14); lanes(AHEAD, [[0, 0], [-8.4, 1], [7.7, 1]], 22); lanes(LEFT, [[-6.9, 1], [-13.1, 1], [6.9, 1], [13.1, 1]], 7); lanes(RIGHT, [[-7.6, 1], [-13.7, 1], [7.5, 1]], 30); lanes(NEAR, [[0, 0], [-7.4, 1], [7.4, 1], [14.6, 1]], 14);
    // (short dashes that lead the wheels through the middle)
    for (const [a, b] of [[[-12, 6.4], [14, 3.4]], [[-3, 17], [-4, -4]]]) P.along(track([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b].map(E), 1), 0, { dash: 1.9, gap: 3.4 }); W.add(P.mesh(worn(R, pools.lit(onRoad)))); const S = []; for (const [T, o, d] of [[AHEAD.T, 7.6, 34], [AHEAD.T, 7.6, 62]]) arrow(S, at, RY, ...off(T.at(d), o).slice(0, 2), true); W.add(paint(S, worn(R)), 0, 0, { y: 0.03 - KERB }); }
  yield;

  // ---- the green: zelkovas behind the kerbs, hedges on the islands, woods between the towers
  { const G = [[0x27452a, 0x1f3b26, 0x335430, 0x40633a], [0x24402b, 0x1d3627, 0x2e4e30, 0x3b5d38], [0x2d4b29, 0x243f25, 0x3a592f, 0x476a38]], T = [], tree = (u, s, k) => { const q = at(u, s); if (free(u, s, 3.4, 13, 4.5) && eyeAt(W, q.x, q.z) > 19 && T.every((p) => hypot(p[0] - q.x, p[2] - q.z) > 7.5)) T.push([q.x, 0, q.z, r() * TAU, k * (0.88 + 0.24 * r())]); };
    const row = ({ T: Q, left, right }, e, o, from, till, step, k = 1.55) => { for (let d = from; d < min(Q.L - 2, till); d += step * (0.85 + 0.3 * r())) tree(...off(Q.at(d), e > 0 ? left + o + r() * 2 : -right - o - r() * 2).slice(0, 2), k); };
    row(LEFT, -1, 5, 16, 170, 13); row(LEFT, -1, 17, 22, 120, 15); row(LEFT, 1, 5, 40, 150, 14); row(RIGHT, -1, 5, 32, 200, 13); row(RIGHT, -1, 18, 40, 150, 17); row(RIGHT, 1, 5, 34, 190, 13); row(NEAR, 1, 6, 12, 140, 14); row(NEAR, 1, 19, 20, 110, 17); row(AHEAD, 1, 6, 46, 230, 15);
    for (const [u, s, k] of [[35, 14.6, 0.95], [43, 14.6, 1.0], [52, 14.6, 0.95], [66, 14.6, 1.0], [30, 25, 1.4], [37, 23.5, 1.5], [33, 35, 1.6], [42, 53, 1.6], [50, 60, 1.5], [36, 46, 1.4], [33, -9.5, 1.2], [41, -8.8, 1.35], [21, -24, 1.3], [84, 20, 1.4], [92, 27, 1.5]]) tree(...E([u, s]), k);
    [2, 4, 5].forEach((n, j) => { const L = T.filter((_, i) => i % 3 === j); if (L.length) for (const m of zelkovas(W, L, { seed: n, leaves: G[j], height: 7.6, near: 20 })) inShade(m, { sun: dim, sky: dusk }); }); yield;
    const g = new THREE.Group(), line = (P) => g.add(hedge(P.map((p) => { const q = at(...E(p)); return [q.x, q.z]; }), { h: 1.5, w: 2.0, seed: P.length, thick: 1, step: 0.9 })); line([[9.6, 30.2], [25, 58], [42, 88.5]]); line([[42, 88.5], [60, 117], [76.6, 143]]); line([[-5.6, -15], [-5.1, -24], [-4.6, -32.5]]); g.name = 'hedges'; W.add(inShade(g, { sun: dim }), 0, 0, { y: -0.08 }); yield;
    const air = country(W, { clear: 60, reach: 700, most: 0.5, floor: -6, mist: 0 }), wood = new Wood(120, 24), D = [0x3f5c3a, 0x35523a, 0x4c6a3c, 0x2f4a36, 0x58743f], add = (u, s, h) => wood.add(BROAD + floor(r() * 5), -s, -0.6, u, h, D[floor(r() * 5)], { seed: r() });
    for (let i = 0; i < 260; i++) { const u = 200 + r() * 420, e = r() < 0.5 ? -1 : 1; add(u, 2 + e * (24 + r() ** 1.5 * 150), 14 + r() * 10); } for (let i = 0; i < 90; i++) { const [u, s] = off(RIGHT.T.at(120 + r() * 160), r() < 0.5 ? 24 + r() * 60 : -34 - r() * 50); add(u, s, 13 + r() * 9); } set.add(wood.group(air, { name: 'trees at their feet' })); } yield;

  // ---- the traffic, a function of the beat. Ours drive until the lights change: whoever is over his line by then drives on, the next ones stop. The other two arms wait all the time, and so
  // does the far end of the road ahead; nobody drives any more when the line comes to where they were
  const cars = []; { const PACE = 8, all = [['taxi', 0x1c2340], ['car', 0xe9ebea], ['taxi', 0xf0b41c, { mark: 0xd8382a }], ['van', 0xf1f2f0], ['car', 0x20242a], ['taxi', 0x1c2340], ['car', 0x8d1f28], ['van', 0x9fb3bd], ['car', 0x5c6470]], one = (T, left, d, i, kind) => { const o = (kind || car(...all[i % all.length])).clone(), big = !!kind; W.add(o); o.traverse((m) => { m.frustumCulled = true; }); cars.push({ o, T, left, d, wide: big ? 1.9 : 1.25, long: big ? 10.3 : 4.5, f: [glow.next(), glow.next()], g: strokes.next() }); };
    // T: a way through the whole crossing, stop: where on it one stops, last: when the last one is over it, then one every few beats before that
    const through = (P, stop, last, every, n, i0, wait = 0) => { const T = track(P); for (let i = 0; i < n; i++) { const pass = last - i * every - 0.7 * r() * (i ? 1 : 0); one(T, 0, (b) => stop + (b - pass) * PACE, i0 + i); } for (let i = 0; i < wait; i++) { const rest = stop - 0.8 - i * 11.6, come = change + 1.2 + i * 1.5; one(T, 0, (b) => { const x = rest + (b - come) * PACE, e = 9; return x < rest - e ? x : rest - e * Math.exp(-(x - rest + e) / e); }, i0 + 5 + i); } };
    const nearLane = (d, o) => off(NEAR.T.at(d), o).slice(0, 2), OUT = (o) => [...[150, 110, 70, 40, 16].map((d) => nearLane(d, -o)), E([-6, 6.4 - o / 6]), E([10, 1.4 - o / 14]), ...[24, 60, 120, 220, 325].map((u) => E([u, -0.9]))], IN = (s, o) => [...[250, 150, 80, 45, 27].map((u) => E([u, s])), E([8, s + 3.4]), E([-6, s + 7]), ...[4, 20, 45, 90, 140].map((d) => nearLane(d, o))];
    const lineOf = (P, x) => { const T = track(P); let best = 0, b = 1e9; for (let d = 0; d < T.L; d += 0.5) { const [u, s] = T.at(d), q = hypot(u - x[0], s - x[1]); if (q < b) { b = q; best = d; } } return best; };
    { const P = OUT(4.2); through(P, lineOf(P, nearLane(11.6, -4.2)) - 5, change - 0.4, 2.7, 5, 0, 1); } { const P = OUT(10.5); through(P, lineOf(P, nearLane(11.6, -10.5)) - 5, change - 1.9, 4.4, 3, 3, 1); } { const P = IN(6.4, 4.6); through(P, lineOf(P, E([27.6, 6.4])) - 5, change - 0.9, 3.6, 4, 6); } { const P = IN(9.3, 11); through(P, lineOf(P, E([27.6, 9.3])) - 5, change - 3.0, 5.2, 2, 1); }
    const queue = ({ T }, from, o, list) => { let d = from; for (const i of list) { const big = i === 'bus', h = big ? 10.6 : 5; d += h; const at_ = d; one({ L: T.L, at: (x) => { const [u, s, hu, hs] = T.at(x); return [u, s, -hu, -hs]; } }, o, () => at_, big ? 0 : i, big ? cityBus({ night: 0.9, band: 0x2f7f9a, no: '宿75', to: '新宿駅西口', ad: 'ナナホシ 24h' }) : null); d += h + 0.8 + r() * 0.8; } };
    queue(LEFT, 5.8, 3.9, [5, 1, 7]); queue(LEFT, 5.8, 10.1, [2, 4]); queue(LEFT, 5.8, 16.1, ['bus', 3]); queue(RIGHT, 28.8, 4.6, [1, 0, 3]); queue(RIGHT, 28.8, 10.8, [6, 7]); queue(RIGHT, 28.8, 17, [4, 2, 8]); } yield;
  // (those that wait at the next lights, far down the road ahead: with their tails toward us)
  const far = farCar('car'), away = []; for (const [T, o, from] of [[AHEAD.T, 7.6, 190], [RIGHT.T, 4.8, 150], [RIGHT.T, 11, 150], [LEFT.T, 4.6, 150]]) for (let i = 0; i < 4; i++) { const [u, s, hu, hs] = off(T.at(from + i * 11.5 + r()), o), q = at(u, s), ry = RY + turn(hu, hs); away.push({ ...q, ry, f: [glow.next(), glow.next()] }); } { const im = new THREE.InstancedMesh(far.geometry, far.material, away.length), X = new THREE.Matrix4(), c = new THREE.Color(), COL = [0xc9cdd1, 0x1c1f26, 0xe9ebea, 0x2a3f6a, 0x8d1f28, 0x50565e]; away.forEach((q, i) => { im.setMatrixAt(i, X.makeRotationY(q.ry).setPosition(q.x, -KERB, q.z)); im.setColorAt(i, c.set(COL[i % 6])); }); im.name = 'cars far off'; im.castShadow = false; W.add(im); } yield;
  // ---- the lights that glow by themselves, and what they draw on the wet road
  W.each((b, dt, t, head) => { const l = H.L.value, w = l * wet.value; beam.show(b < change ? 0 : b < change + 1.2 ? 1 : 3); beam.update();
    for (const h of halos) h.f(h.x, h.y, h.z, h.size, h.colour, h.k()); for (const q of reds) q.f(q.x, q.y, q.z, 6.4, 0xff2a20, 0.9 * l); for (const q of tops) { q.f(q.x, 14.1, q.z, 3.4, 0xffd9a0, 0.75 * l); if (q.g) q.g(q.x, 14, q.z, 0.8, 0xffd2a0, 0.7 * w); } for (const q of under) { q.l.k = 0.5 * l; if (q.f) q.f(q.x, 10, q.z, 1.3, 0xffb478, 0.75 * w); }
    for (const q of away) for (const i of [0, 1]) q.f[i](q.x - 4.6 * sin(q.ry) + (i ? 1.2 : -1.2) * cos(q.ry), 1.4 - KERB, q.z - 4.6 * cos(q.ry) - (i ? 1.2 : -1.2) * sin(q.ry), 1.6, 0xff3020, 0.9 * l);
    for (const c of cars) { const d = c.d(b), on = d > 1 && d < c.T.L - 1, [u, s, hu, hs] = off(c.T.at(d), c.left), q = at(u, s), ry = RY + turn(hu, hs), y = high(u, s); c.o.visible = on; c.o.position.set(q.x, y, q.z); c.o.rotation.y = ry;
      const fx = sin(ry), fz = cos(ry), back = (head.x - q.x) * fx + (head.z - q.z) * fz < 0, z = back ? -c.long - 0.1 : c.long + 0.15, k = on ? l : 0; [-c.wide, c.wide].forEach((x, i) => c.f[i](q.x + fx * z + fz * x, y + 1.5, q.z + fz * z - fx * x, back ? 1.7 : 2.8, back ? 0xff2a1a : 0xfff0d4, (back ? 1.0 : 1.35) * k)); c.g(q.x + fx * z, y + 1.5, q.z + fz * z, back ? 1.1 : 1.6, back ? 0xff3020 : 0xffe6c0, (back ? 0.6 : 0.8) * k * wet.value); } });

  // ---- what stands at the kerbs: rails between the zebras, small lights for those on foot, where the bus stops
  { const rails = [], rail = (P, solid = false) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = floor(l / 4), hu = (b[0] - a[0]) / l, hs = (b[1] - a[1]) / l; for (let j = 0; j < n; j++) { const d = (l - n * 4) / 2 + j * 4 + 2, u = a[0] + hu * d, s = a[1] + hs * d; if (near(u, s) < 4.2 || !W.clear(at(u, s).x, at(u, s).z, { hw: 2, H: 1.9 })) continue; if (near(u, s) < 7) put(guard().clone(), u, s, 0, turn(hu, hs) + PI / 2, true); else { const q = at(u, s); rails.push([q.x, 0, q.z, RY + turn(hu, hs) + PI / 2]); } } } }, side = ({ T, left, right }, e, from, till) => { const P = []; for (let d = from; d <= min(till, T.L); d += 12) P.push(off(T.at(d), e > 0 ? left + 0.9 : -right - 0.9).slice(0, 2)); rail(P); };
    rail([[24.6, -2.2], [32.4, -12]]); rail([[107.2, 32], [113.8, 23.4]]); rail([[49, 42.4], [58, 48.2]]); side(NEAR, -1, 16, 90); side(NEAR, 1, 14, 100); side(LEFT, 1, 20, 90); side(LEFT, -1, 16, 40); side(LEFT, -1, 66, 130); side(RIGHT, -1, 30, 140); side(RIGHT, 1, 30, 140); side(AHEAD, 1, 26, 130); side(AHEAD, -1, 26, 130); W.many(guard(), rails, { shadow: false });
    const small = (u, s, hu, hs, free_) => { const [a, b] = [walkLight(0), walkLight(1)].map((o) => put(o.clone(), u, s, 0, turn(hu, hs))); W.each((t) => { const go = free_ || t > change + 1.2; a.visible = !go; b.visible = go; }); };
    small(33.6, -10.4, 1, 0, 1); small(98.6, -15.4, -1, 0, 1); small(107.6, 38.6, -0.94, 0.34, 1); small(58.8, 51.4, 0.94, -0.34, 1); small(21.6, 2.8, 0.41, 0.91, 0); small(47.6, 41.6, -0.41, -0.91, 0); small(117.4, -13.4, 0, 1, 0); small(118.4, 22.4, 0, -1, 0); put(busStop('警察署裏').clone(), 80.0, -47, 0, PI / 2); W.add(manholes(at, RY, r, -30, 190, () => 6), 0, 0, { y: 0.03 - KERB }); } yield;
  // ---- who is out at this hour: some wait at the kerb, some walk over the two zebras where one may, some along the pavements. Nobody comes between the line and whoever looks
  { const P = [], q = rng(seed + 9), one = (u, s, hu, hs, go, y = 0) => { const p = at(u, s), t = RY + turn(hu, hs); if (near(u, s) < 2.6 || !strolls(W, p.x, p.z, t, go) || P.some((f) => hypot(f[0] - p.x, f[1] - p.z) < 1.5)) return 0; P.push([p.x, p.z, t, go, 0.86, undefined, y]); return 1; };
    for (const [u, s] of [[21.6, 0.4], [23.2, -1.8], [19.4, -0.6], [18.2, 2.6], [20.6, -2.8]]) one(u, s, 0.41 + 0.3 * (q() - 0.5), 0.91, 0); for (const [u, s] of [[41, 41.2], [43.6, 42.4], [39.4, 42.8], [45, 40.8]]) one(u, s, -0.41, -0.91 + 0.3 * q(), 0); for (let i = 0; i < 5; i++) { one(105.5 + q() * 9, -13.6 - q() * 3, 0.1 * (q() - 0.5), 1, 0); one(107 + q() * 9, 23.4 + q() * 3, 0.1 * (q() - 0.5), -1, 0); } for (let i = 0; i < 5; i++) one(79.4 + q(), -50 - i * 2.2, -1, 0.3 * (q() - 0.5), 0);
    for (let i = 0; i < 40 && P.length < 58; i++) { const [A, e, o] = [[LEFT, -1, 5], [RIGHT, -1, 5], [RIGHT, 1, 5], [AHEAD, 1, 5], [AHEAD, -1, 5], [NEAR, 1, 5], [LEFT, 1, 5]][i % 7], [u, s, hu, hs] = off(A.T.at(24 + q() * 110), e > 0 ? A.left + 2 + q() * o : -A.right - 2 - q() * o), f = q() < 0.5 ? 1 : -1; one(u, s, hu * f, hs * f, 1); }
    for (let i = 0, n = 0; i < 60 && n < 11; i++) { const u = (q() < 0.5 ? 48 : 84) + q() * 3, s = -27.5 + q() * 12.6; n += one(u, s, q() < 0.5 ? 1 : -1, 0, 1, high(u, s)); } for (let i = 0, n = 0; i < 40 && n < 9; i++) { const t = 0.25 + 0.5 * q(), o = (q() - 0.5) * 10, f = q() < 0.5 ? 1 : -1; n += one(lerp(104.6, 62.6, t) + 0.34 * o, lerp(35.5, 50.7, t) + 0.94 * o, -0.94 * f, 0.34 * f, 1, -KERB); }
    crowd(W, P, { seed, wear: 'office' }); } yield;
  inTheWet(W, [set, ...cars.map((c) => c.o)], B0 - 1, B1 + 1, { y: -KERB, wet });
  return { at, RY, put, home, beam, hours: H };
}
