// The Italian restaurant in the evening: a hall two storeys high, dark wood and warm lamps. White cloths along the right under a gallery on
// iron columns, behind them tall arched windows on a blue street; along the left the bar, green stools, a wall of wine; at the far end the
// open kitchen, bright, a wood fire in its oven; beside it a winding stair and the door out into the night. The floor is laid with
// diamonds, black, cream and sea green; the way is a band of pale tiles in it.
//
//   const H = yield* trattoria(W, B0, B1);      with the light DINNER, as the place's keys: [[B0, ...DINNER]]
//
//   It asks for a passage of small zigzags that goes on slantwise, and one long straight at its end: that one leads past the kitchen to the
//   door. The hall is set by the last tap before that straight, so it always arrives at the same place; it is about 34 m long up to there.
//     guests: false   nobody at the tables      staff: false   no cooks, no barman (put your own)
//     answers: false  no candle is lit by a tap; H.on(beat) does it when you say so
//   H.taki, H.okudera { x, z, ry }   where there is room for them: he in the free lane before the bar, she beside a table of guests
//   H.at(X, Z)       a place in the hall in world metres; X to the left of the way's middle, Z along it, in decimetres of a real room
//   H.L              the light in here (places/indoor.js): H.L.lit(material) for whatever you bring yourself
//
// Not seen in the film: how the hall looks as a whole. From the stills: the slatted chairs, the floor, the green stools, the bar with its
// piled cups, the kitchen of steel and paper lists. The rest follows the kind of place it is; its name and everything written are made up.
import * as THREE from 'three';
import { Kit, box, rbox, rboxLite, lathe, tube, ball, once, rng, held, tween, ease, craftMat, METAL, GLAZE, WOOD, CLOTH, PAPER, LEAF, PAINT as FLAT } from 'models/core.js';
import * as T from 'models/trattoria.js';
import { posAt, P, MPB } from '../engine/path.js';
import { groundMat } from '../engine/ground.js';
import { MIRROR, MIRROR_GLSL, reflects } from '../engine/mirror.js';
import { indoor } from './indoor.js';
import { way } from './way.js';
import { crowd } from './folk.js';
import { Glows } from './rails.js';

const { PI, sin, cos, abs, max, min, floor, hypot } = Math, C45 = Math.SQRT1_2, V = (...a) => new THREE.Vector3(...a);
// in decimetres of a real room, X to the left of the aisle's middle, Y up, Z along it. The left wall, the right one, where one comes from, the end wall; the kitchen's
// front; the gallery's floor and edge; the ceiling; the last tap; from one column to the next, and where the first stands
const LEFT = 80, RIGHT = -82, Z0 = -95, Z1 = 255, FRONT = 205, GAL = 36, EDGE = -57.5, CEIL = 98, LAST = 181.7, PASS = 9.06, BAY = 39, FIRST = -75.5, COLS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => FIRST + i * BAY), WINS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => FIRST + (i + 0.5) * BAY);
const twin = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; const k = m.customProgramCacheKey(); c.customProgramCacheKey = () => k; return c; };
// (walls, ceiling, the gallery's floor: without the glow that look.js draws round the edges of things; long flat faces seen at a slant went milky with it)
const plain = (L, g) => { L.plain ??= (() => { const m = craftMat({ hall: L.U.inF.value.x.toFixed(2) + ',' + L.U.inF.value.y.toFixed(2) }); m.defines = { ...m.defines, LOOK_GROUND: '' }; return L.lit(m, { gloss: 0.7 }); })(); const o = new THREE.Mesh(g, L.plain); o.castShadow = o.receiveShadow = true; return o; };
const GLOBES = [56, 82, 108, 134, 160], PLASTER = 0x9e8872, ROSE = 0xb9725c, PANEL = 0x4c3024, MOSS = 0x2f5146, GOLD = 0xc79a4c, CREAM = 0xb99c78, MARBLE = 0xd9d6d2;
// This light is the people's and the line's: soft and warm, from high up in front on the left, as if from all the chandeliers together. The hall takes little of it (share), its
// light is worked out lamp by lamp; the sun here gives things their shadow on the floor
export const DINNER = [{ con: 1.12, sun: { colour: 0xffdab4, k: 2.2, x: 12.7, z: 1.4, y: 24 }, sky: 0xc0b2d0, ground: 0xc4997a, hemi: 1.65, air: 0x232a5c, top: 0x141c48, exposure: 1.12, bloom: 0.62, aces: 0.35, sat: 1.1, fog: [400, 1500],
  film: { zen: 0x141d4c, mid: 0x24316e, hor: 0x4a4f8c, lit: 0x8088b8, litK: 0.5, sh: 0x2a3060, sunC: 0x9aa4d8, sunE: 0.3, sunX: -0.7, sunZ: 0.7, cum: 0.2, heapAt: 0.1, heapWide: 1.2, high: 0.2, flare: 0, disc: 0, star: 0.2 } },
{ shade: [0.90, 0.86, 1.14], shadeK: 0.7, lift: 0.16, grain: 0.04, air: 0, rim: [1, 0.8, 0.56], rimK: 0.35, cloud: 0, wind: 0.3, pool: 0.28, leak: 0, leakC: 0xffc080 }];

export function* trattoria(W, B0, B1, { k = 1.8, seed = 1, guests = true, staff = true, answers = true } = {}) {
  // ---- where it stands: along the zigzag's own slant, its middle in the aisle, its last tap at the kitchen
  const s = k / 10, O = posAt(B0), loc = (p) => [((p.x - O.x) + (p.z - O.z)) * C45, ((p.z - O.z) - (p.x - O.x)) * C45], taps = P.map(q => q.beat).filter(b => b > B0 && b < B1); let last = taps.length - 1; for (let i = 0; i < taps.length - 1; i++) if (taps[i + 1] - taps[i] > 1.2 && taps[i] > B0 + 1) { last = i; break; }
  const end = taps[last] ?? B1, S = []; for (let b = B0; b <= end; b += 0.125) S.push(loc(posAt(b))[1]); const mid = (Math.max(...S) + Math.min(...S)) / 2, u0 = loc(posAt(end))[0] - LAST * s, ox = O.x + (u0 - mid) * C45, oz = O.z + (u0 + mid) * C45;
  const at = (X, Z) => ({ x: ox + (X + Z) * C45 * s, z: oz + (Z - X) * C45 * s }), R = new THREE.Group(), r = rng(seed * 131 + 7), put = (o, X = 0, Y = 0, Z = 0, ry = 0) => { o.position.set(X, Y, Z); o.rotation.y = ry; R.add(o); return o; }, still = (o) => { o.traverse(q => { q.castShadow = false; }); return o; };
  R.name = 'the restaurant'; R.scale.setScalar(s); W.add(R, ox, oz, { ry: PI / 4 }); const hard = (o) => { W.solids.add(o, W.cur, { fix: true }); return o; };
  // ---- the lamps, in rows; the blue of the evening through the windows on the right
  const row = (X, Y, Z, n, step, o) => ({ at: [Z * s, Y * s, -X * s], step: [(step[1] ?? step) * s, -(step[1] === undefined ? 0 : step[0]) * s], n, ...o, reach: o.reach * s }), ALL = -1.3;
  const L = indoor({ at: [ox, oz], ry: PI / 4, wall: -RIGHT * s, pane: [Z0 * s, Z1 * s, 6 * s, 76 * s], post: [-9], sky: 0x4a66d8, haze: 0x5f6ac8, k: 1.15, amb: 0.6, share: [0.05, 0.28],
    lamps: [{ at: [216 * s, 21 * s, -45 * s], to: [150 * s, 2 * s, -22 * s], colour: 0xffb870, k: 4.2, reach: 34 * s, cone: 0.15 }, { at: [246 * s, 29 * s, 36 * s], to: [243 * s, 0, 38 * s], colour: 0xffc68c, k: 2.6, reach: 13 * s, cone: 0.0 }],
    rows: [row(8, 61, 20, 3, 65, { colour: 0xffc68c, k: 3.4, reach: 34, cone: 0.6 }), row(52.4, 19.7, GLOBES[0], 5, 26, { colour: 0xffcf96, k: 3.4, reach: 7.5, cone: ALL }), row(-70, 28, WINS[1], 7, BAY, { colour: 0xffc68a, k: 8, reach: 10, cone: 0.6 }),
      row(-75, 60, COLS[1], 7, BAY, { colour: 0xffc68a, k: 5, reach: 5.2, cone: ALL }), row(74, 69, COLS[0], 8, BAY, { colour: 0xffc68a, k: 5, reach: 5.2, cone: ALL }), row(14, 31, 231, 4, [18, 0], { colour: 0xfff0d6, k: 3.4, reach: 17, cone: -0.2 }), row(7.4, 67, 251, 4, [23, 0], { colour: 0xffc68a, k: 4.4, reach: 6, cone: ALL }),
      row(61, 46, 44.5, 8, 17, { colour: 0xffb468, k: 3.6, reach: 12, cone: ALL })] });
  // ---- the hall
  put(floorOf(W, L, B0, B1, { ox, oz, s, at })); put(still(shell(L))).name = 'the walls'; yield; put(still(ceiling(L))).name = 'the ceiling'; const g = gallery(L); put(g.slab).name = 'the gallery'; hard(put(g.columns)); put(still(g.rails)); yield;
  put(still(windows(L))).name = 'the windows'; { const out = street(put); W.each((b) => { for (const o of out) o.visible = b < B1 - 2.7; }); } yield;      // (a picture must not be left standing in the open when the next place has taken the wall before it: it goes first)
  // ---- the left side: the bar and the wall of wine behind it; the benches before one gets there
  put(winewall(L, r)).name = 'the wall of wine'; yield; { const b = bar(L, r); hard(put(b.counter)); put(b.on); } hard(put(T.many(T.stool(7.8), L.kit, 'bar stools', Array.from({ length: 14 }, (_, i) => [43.6 + (r() - 0.5) * 1.2, 0, 47 + i * 8.7, (r() - 0.5) * 0.5])))); yield; put(leftside(L, r)).name = 'the left wall'; yield;
  // ---- the end: the kitchen, a floor with tables over it, the stair
  const K = kitchen(L, r); hard(put(K.front)); put(K.room); put(K.lamps); yield; { const d = new T.Goods(641); d.at(-8, 0, 235, {}, () => T.winding(d, GAL + 0.6, { n: 20, a0: -PI / 2, sweep: 1.579 })); const o = d.mesh(L, 'the winding stair'); hard(put(o)); } put(loft(L)).name = 'over the kitchen'; yield; { const e = entry(L); hard(put(e.stands)); put(e.rest).name = 'by the door'; } yield;
  // ---- tables: a row under white cloth along the aisle, round ones at the windows, more upstairs
  const F = furnish(L, r); for (const o of F.hard) hard(put(o)); for (const o of F.soft) put(o); yield;
  // ---- lamps that hang
  { const d = new T.Goods(651); T.chandelier(d, CEIL - 54); put(still(d.set(L, 'chandeliers', [20, 85, 150].map(z => [8, 54, z])))); const e = new T.Goods(652); T.pendant(e, CEIL - 3 - 70, { c: 0x5a2f2a, R: 2.0 }); const f = new T.Goods(653); T.pendant(f, GAL - 3 - 27.5, { c: 0x2f5146, R: 1.9 }); put(still(e.set(L, 'lamps upstairs', WINS.slice(1).map(z => [-70, 70, z])))); put(still(f.set(L, 'lamps under the gallery', WINS.slice(1).map(z => [-70, 27.5, z])))); }
  yield;
  // ---- the light that hangs in the air about each of them
  const G = new Glows(W, 160), halo = (X, Y, Z, size, colour, k) => { const p = at(X, Z); G.next()(p.x, Y * s, p.z, size, colour, k); };
  for (const z of [20, 85, 150]) for (let i = 0; i < 18; i++) { const up = i > 11, a = (up ? (i - 12) / 6 : i / 12) * 2 * PI, q = up ? 4.4 : 8.6; halo(8 + q * cos(a), 54 + (up ? 9 : 4.9), z + q * sin(a), 0.8, 0xffb25c, 0.7); }
  for (const z of COLS) { halo(LEFT - 2.8, 70, z, 1.9, 0xffa850, 0.5); halo(RIGHT + 4, 62, z, 1.9, 0xffa850, 0.5); } for (const z of WINS.slice(1)) halo(-70, 27, z, 1.7, 0xffb868, 0.6); for (const z of GLOBES) for (const e of [-1, 1]) halo(52.4, 19.7, z + e * 2.3, 1.5, 0xffc27a, 0.45); for (let i = 0; i < 7; i++) halo(66.5 - i * 7, 18, FRONT - 0.8, 1.1, 0xffb060, 0.55);
  // ---- who is here, and what the taps do
  if (guests || staff) people(W, at, s, F.seats, { guests, staff, seed }); yield; const lit = candles(W, G, put, at, s, F.lights, taps.slice(0, last + 1).map(b => { const p = posAt(b); return (p.x - ox + p.z - oz) * C45 / s; })), pass = plates(L, put); fire(W, put); yield;
  const st = held({ n: 0 }), on = () => { const i = st.n++; lit[i]?.(); if (i % 3 === 1) pass[floor(i / 3) % pass.length](); };
  if (answers) for (const b of taps.slice(0, last + 1)) W.onTap(b, on);
  // ---- what the floor shows of it; how much of the light each spot of it sees past tables, chairs and the bar
  { const want = /^(the walls|the gallery|the street outside|the front of the kitchen|the kitchen|the bar|tables|over the kitchen|chandeliers|lamps)/, see = []; R.traverse(o => { if (o.isMesh && (want.test(o.name) || /, light$/.test(o.name)) && !/glass|printed/.test(o.name)) see.push(o); }); reflects(W, see, B0 - 1.5, B1); }
  yield* L.settle({ u0: Z0 * s, u1: Z1 * s, s0: -LEFT * s, s1: -RIGHT * s, cell: 2.4 * s, rays: [9, 2] }, F.boxes.map(([X, Z, w, d, h, y]) => ({ u: Z * s, s: -X * s, a: 0, w: d * s, d: w * s, h: h * s, y: y * s })));
  const spot = (X, Z, ry) => ({ ...at(X, Z), ry: ry + PI / 4 }); return { group: R, L, at, s, on, taki: spot(33, 104, 0), okudera: spot(-30.5, 114.5, 0.5 * PI) };
}

// ---------------------------------------------------------------- the floor
const polished = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = function (q, r) { was.call(this, q, r); q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `{ float g = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); vec4 l = mirrorOf(vGp, tilt * vec2(0.010, 0.016), 0.010); outgoingLight = outgoingLight * (1.0 - 0.25 * l.a) + l.rgb * (0.10 + 0.95 * g * g) * dull; }\n#include <opaque_fragment>`); }; return m; };
// square tiles laid along the way's own two directions, so the way is whole tiles; seen along the hall they stand on their corners. Black and cream by turns, some
// of them sea green, every four in a frame of thin brass; polished: the lamps and the kitchen lie in it upside down
function floorOf(W, L, B0, B1, { ox, oz, s }) {
  const o = P.find(q => q.beat > B0 + 0.2) ?? { x: 0, z: 0 }, c = MPB / 24, m = L.lit(polished(groundMat(`{ vec2 q = (p - vec2(${(500 + o.x).toFixed(4)}, ${(500 + o.z).toFixed(4)})) / ${c.toFixed(5)} + 600.0, i = floor(q), f = fract(q); float id = gH(i), kind = mod(i.x + i.y, 2.0), px = fwidth(q.x) + fwidth(q.y), near = 1.0 - smoothstep(0.25, 1.1, px);
    vec3 dark = vec3(0.036, 0.036, 0.056), pale = vec3(0.225, 0.18, 0.14), sea = vec3(0.036, 0.100, 0.112); float t = step(0.5, mod(floor(i.x * 0.5) + floor(i.y * 0.5), 2.0));
    vec3 a = kind > 0.5 ? mix(dark, sea, t) : pale; a *= 0.80 + 0.34 * id + 0.12 * gN(p * 3.0) * near; vec3 far = mix(mix(dark, sea, 0.5), pale, 0.5); c = mix(far, a, 0.25 + 0.75 * near);
    float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)); c *= 1.0 - 0.6 * gLine(e, 0.035) * near; rough = 0.30 + 0.10 * id + 0.16 * gN(p * 0.9); bump += (vec2(id, fract(id * 9.1)) - 0.5) * 0.02 * near; tilt = (vec2(id, fract(id * 9.1)) - 0.5) * near; dull = 0.55 + 0.45 * gN(p * 0.5 + 7.0); }`, { colour: 0xffffff, name: `trattoria floor ${ox.toFixed(2)},${oz.toFixed(2)}`, tools: 'vec2 tilt; float dull; ' + MIRROR_GLSL, uniforms: MIRROR })), { gloss: 1.6 });
  for (const q of way(W, B0 - 2.5, B1, { kind: 'tile', half: c * 2, name: 'the way' })) q.material = L.lit(twin(q.material), { gloss: 1.2 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(LEFT - RIGHT + 4, Z1 + 60 - Z0).rotateX(-PI / 2).translate((LEFT + RIGHT) / 2, 0, (Z1 + 60 + Z0) / 2), m); f.receiveShadow = true; f.name = 'the floor'; return f;
}

// ---------------------------------------------------------------- walls. Each is drawn as if one stood before it: x to the right (the left wall: x = Z; the right one: x = -Z; the end: x = -X)
const left = (d, f) => d.at(LEFT, 0, 0, { ry: -PI / 2 }, f), right = (d, f) => d.at(RIGHT, 0, 0, { ry: PI / 2 }, f), far = (d, f) => d.at(0, 0, Z1, { ry: PI }, f);
const arch = (S, w, y0, y1, up) => { S.moveTo(-w, y0); S.lineTo(-w, y1); S.absellipse(0, y1, w, up, PI, 0, true); S.lineTo(w, y0); S.lineTo(-w, y0); return S; }, WIDE = 12.4, LOW = [5, 21.5, 6.5], HIGH = [44, 64, WIDE], DOOR = { X: -66, w: 12, y: 19, up: 10 };
function shell(L) {
  const w = new Kit(501), wall = (x0, x1, y0, y1, c, z = 0) => { const a = x1 - x0, b = y1 - y0; w.add(new THREE.PlaneGeometry(a, b, max(1, Math.round(a / 9)), max(1, Math.round(b / 9))), c, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z, { v: 0, tint: (x, y) => { const Y = y + (y0 + y1) / 2; return (0.78 + 0.22 * min(1, Y / 9)) * (0.80 + 0.20 * min(1, (CEIL - Y) / 14)); } }); };
  left(w, () => { wall(Z0, FRONT, 0, 14, MOSS); wall(Z0, FRONT, 14, CEIL, PLASTER); wall(FRONT, Z1, GAL, CEIL, PLASTER); });
  // the right wall: a pair of tall windows in every bay, one over the other
  const bay = once('trattoria bay', () => { const q = new THREE.Shape([[-BAY / 2, 0], [BAY / 2, 0], [BAY / 2, CEIL], [-BAY / 2, CEIL]].map(p => new THREE.Vector2(...p))); q.holes.push(arch(new THREE.Path(), WIDE, ...LOW), arch(new THREE.Path(), WIDE, ...HIGH)); return new THREE.ExtrudeGeometry(q, { depth: 3.4, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -3.4); });
  right(w, () => { for (const z of WINS) w.add(bay, PLASTER, FLAT, -z, 0, 0, { v: 0, tint: (x, y) => (0.74 + 0.26 * min(1, y / 9)) * (y > 30 && y < 40 ? 0.86 : 1) * (0.82 + 0.18 * min(1, (CEIL - y) / 14)) }); wall(-Z1, -(COLS[7] + BAY), 0, CEIL, PLASTER); });
  // the end: the kitchen under its own floor, the open door
  far(w, () => { const q = new THREE.Shape([[-LEFT, 0], [-RIGHT, 0], [-RIGHT, CEIL], [-LEFT, CEIL]].map(p => new THREE.Vector2(...p))), a = arch(new THREE.Path(), DOOR.w, 0.01, DOOR.y, DOOR.up); q.holes.push(new THREE.Path(a.getPoints(10).map(v => v.add(new THREE.Vector2(-DOOR.X, 0))))); q.holes.push(new THREE.Path(arch(new THREE.Path(), 13, 46, 66, 13).getPoints(12).map(v => v.add(new THREE.Vector2(24, 0))))); w.add(new THREE.ExtrudeGeometry(q, { depth: 3.4, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -3.4), PLASTER, FLAT, 0, 0, 0, { v: 0, tint: (x, y) => 0.80 + 0.2 * min(1, y / 9) }); });
  return plain(L, w.geo(0));
}
// ---------------------------------------------------------------- the ceiling: dark beams both ways, plaster between
function ceiling(L) {
  const c = new Kit(502), w = LEFT - RIGHT, X = (LEFT + RIGHT) / 2, len = Z1 - Z0, Z = (Z0 + Z1) / 2; c.add(new THREE.PlaneGeometry(w, len, 12, 24).rotateX(PI / 2), CREAM, FLAT, X, CEIL, Z, { v: 0 });
  for (const z of [...COLS, COLS[7] + BAY]) { c.add(box(w, 5, 3.2, 0.1), PANEL, WOOD, X, CEIL - 2.5, z, { g: 0 }); for (const q of [-9.75, 9.75]) c.add(box(w, 1.6, 1.3, 0.05), PANEL, WOOD, X, CEIL - 0.8, z + BAY / 2 + q, { g: 0 }); c.add(box(w, 1.6, 1.3, 0.05), PANEL, WOOD, X, CEIL - 0.8, z + BAY / 2, { g: 0 }); }
  for (const x of [EDGE, -25, 8, 41]) c.add(box(2.6, 3.4, len, 0.1), PANEL, WOOD, x, CEIL - 1.7, Z, { g: 2 }); for (const x of [LEFT - 1.2, RIGHT + 1.2]) c.add(box(2.4, 5.5, len, 0.2), PANEL, WOOD, x, CEIL - 2.75, Z, { g: 2 });
  return plain(L, c.geo(0));
}
// ---------------------------------------------------------------- the gallery on the right: its floor, the iron that carries it, two storeys of arches
function gallery(L) {
  const g = new Kit(503), w = EDGE - RIGHT, X = (EDGE + RIGHT) / 2, len = Z1 - Z0, Z = (Z0 + Z1) / 2, lo = GAL - 2.6;
  g.add(box(w, 1.0, len, 0.05), 0x7a5236, WOOD, X, GAL - 0.5, Z, { g: 2 }); g.add(box(w, 0.4, len, 0.05), 0x8a6242, WOOD, X, lo, Z, { g: 2 }); for (let z = Z0 + 6; z < Z1; z += 9.75) g.add(box(w, 1.6, 1.1, 0.05), PANEL, WOOD, X, lo + 0.2, z, { g: 0 });
  g.add(box(1.4, 4.4, len, 0.15), MOSS, WOOD, EDGE + 0.2, GAL - 1.8, Z, { g: 2 }); for (const [y, h, out] of [[GAL + 0.3, 0.7, 1.0], [GAL - 1.1, 0.35, 0.75], [GAL - 4.0, 0.6, 0.85]]) g.add(box(1.5, h, len, 0.12), y > GAL ? 0x6a4028 : GOLD, y > GAL ? WOOD : METAL, EDGE + out, y, Z, { g: 2 });
  // spandrels between the columns: an arch below, a wider one under the ceiling
  const span = (key, h, up) => T.front(key, S => { const a = BAY / 2 - 0.9; S.moveTo(-a, 0); S.lineTo(a, 0); S.lineTo(a, -h); S.absellipse(0, -h, a - 0.4, up, 0, PI, false); S.lineTo(-a, -h); }, 0.8, 10); for (const z of WINS) { g.add(span('arch low', 7, 6.2), 0x39564c, METAL, EDGE - 1.2, GAL - 4.2, z, { ry: PI / 2 }); g.add(span('arch high', 17, 15.4), PANEL, WOOD, EDGE - 1.0, CEIL - 5, z, { ry: PI / 2, g: 0 }); }
  const slab = plain(L, g.geo(0)), columns = T.many(T.column(GAL - 4), L.kit, 'iron columns', COLS.map(z => [EDGE - 1.2, 0, z])), rails = new THREE.Group(); columns.userData.big = true;
  const up = T.many(T.column(CEIL - GAL - 5, 0.6), L.kit, 'upper columns', COLS.map(z => [EDGE - 1.0, GAL, z]), { shadow: false }), n = 24, f = 13; rails.add(up, T.many(T.railing(f), L.kit, 'railing', [...Array.from({ length: n }, (_, i) => [EDGE + 0.6, GAL + 0.6, FIRST + (i + 0.5) * f, PI / 2])], { shadow: false })); { const v = new T.Goods(646); for (const [z, w, long] of [[WINS[1] - 4, 15, 8], [WINS[2] + 6, 11, 6.5], [WINS[4], 17, 9], [WINS[5] + 8, 10, 6], [WINS[7] - 6, 14, 8]]) v.at(EDGE + 1.2, GAL + 0.8, z, { ry: PI / 2 }, () => T.ivy(v, w, long, floor(z) + 100)); rails.add(v.mesh(L, 'ivy on the gallery', { shadow: false })); } rails.name = 'the railing';
  return { slab, columns, rails };
}
// ---------------------------------------------------------------- the windows: thin iron bars, a sill, long curtains below; outside the street
function windows(L) {
  const d = new Kit(504), C = 0x26302e, bars = (x, [y0, y1, up], rows, w = WIDE) => { const bar = (a, b, W2, h) => d.add(box(W2, h, 0.6, 0.04), C, METAL, x + a, b, -1.6, { v: 0 }), top = (q) => y1 + up * Math.sqrt(max(0, 1 - q * q / (w * w))); for (const q of [-w / 3, w / 3]) bar(q, (y0 + top(q)) / 2, 0.5, top(q) - y0); for (const e of [-1, 1]) bar(e * (w - 0.35), (y0 + y1) / 2, 0.7, y1 - y0); for (const y of rows) bar(0, y, 2 * w, y === y0 + 0.4 ? 0.8 : 0.45); const A = []; for (let i = 0; i <= 14; i++) { const a = PI - i / 14 * PI; A.push([x + (w - 0.35) * cos(a), y1 + (up - 0.35) * sin(a), -1.6]); } d.add(tube(A, 0.42, 16, 4), C, METAL); };
  right(d, () => { for (const z of WINS) { bars(-z, LOW, [LOW[0] + 0.4, 10.5, 16, 21.5]); bars(-z, HIGH, [HIGH[0] + 0.4, 49, 54, 59, 64]); d.add(rboxLite(27, 0.8, 3.4, 0.2), 0x6a4028, WOOD, -z, LOW[0] - 0.1, 0.4, { g: 0 }); d.add(box(26.4, 4.4, 0.6, 0.05), PANEL, WOOD, -z, 2.4, 0.2, { g: 0 }); d.add(rboxLite(27, 0.7, 3.0, 0.2), 0x6a4028, WOOD, -z, HIGH[0] - 0.1, 0.4, { g: 0 }); } });
  far(d, () => { d.at(24, 0, 0, {}, () => bars(0, [46, 66, 13], [46.4, 51, 56, 61, 66], 13)); });
  const o = L.mesh(d.geo(0)), e = new T.Goods(505); right(e, () => { for (const z of COLS) { e.add(box(4.4, CEIL - 5, 1.3, 0.1), PLASTER, FLAT, -z, (CEIL - 5) / 2, 0.6, { v: 0 }); e.add(box(5.4, 5, 2.2, 0.1), PANEL, WOOD, -z, 2.5, 1.0, { g: 0 }); e.add(box(5.4, 1.6, 2.0, 0.2), CREAM, FLAT, -z, CEIL - 9, 0.9); e.at(-z, 60, 1.2, {}, () => T.sconce(e)); }
    for (const z of WINS) { e.add(new THREE.CylinderGeometry(0.28, 0.28, 34, 8).rotateZ(PI / 2), T.BRASS, METAL, -z, 78.6, 2.0); for (const q of [-1, 1]) { e.add(ball(8), T.BRASS, METAL, -z + q * 17.2, 78.6, 2.0, { s: 0.6 }); e.add(T.drape(5.4, 34, q + 2), T.WINE, CLOTH, -z + q * 14.2, 78.2, 1.9, { sx: q, v: 0 }); } } });
  const all = new THREE.Group(); all.add(o, e.mesh(L, 'between the windows', { shadow: false })); return all;
}
// the picture of the street behind them, twice round the corner: along the right side, and before the door
function street(put) { const m = once('trattoria street', () => new THREE.MeshBasicMaterial({ map: T.night(), color: new THREE.Color(1.15, 1.12, 1.2) })), g = (w, n) => { const g = new THREE.PlaneGeometry(w, 153.6), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * n); return g; }; const all = [put(new THREE.Mesh(g(614, 2), m), RIGHT - 38, 55.8, 160, PI / 2), put(new THREE.Mesh(g(307, 1), m), -10, 55.8, Z1 + 45, PI)]; for (const o of all) o.name = 'the street outside'; return all; }

// ---------------------------------------------------------------- a panel of wood with a raised field, x from its middle; a row of them
const panel = (d, x, y, w, h, z = 0, c = MOSS) => { d.add(box(w - 0.5, h - 0.5, 0.3, 0.02), c, WOOD, x, y, z + 0.15, { g: 0 }); d.add(box(w - 2.4, h - 2.4, 0.5, 0.12), c, WOOD, x, y, z + 0.32, { g: 0, v: 0 }); };
const moulded = (d, x, y, w, z, h = 0.7, c = GOLD, m = METAL, out = 0.5) => d.add(box(w, h, out * 2, min(h, out) * 0.35), c, m, x, y, z, { g: 0 });
// ---------------------------------------------------------------- the wall behind the bar, 36 to 172 along the hall: cupboards, over them eight bays, wine in five of them, old mirrors with lit bottles between
function winewall(L, r) {
  const d = new T.Goods(611), g = new THREE.Group(), n = 8, w = 17, X0 = 36, Y = 11, H = 48, lie = [], rows = [[], [], []], up = [];
  left(d, () => {
    d.add(box(n * w, 9.8, 11, 0.05), MOSS, WOOD, X0 + n * w / 2, 4.9, 5.5, { g: 0 }); d.add(rboxLite(n * w + 1, 0.8, 12.6, 0.2), MARBLE, GLAZE, X0 + n * w / 2, 10.2, 6.1, { v: 0.3 }); d.add(box(n * w, H - Y + 4, 0.4, 0.02), 0x3a241c, WOOD, X0 + n * w / 2, (H + Y) / 2 + 1, 0.3, { g: 0 });
    for (let i = 0; i <= n; i++) { const x = X0 + i * w; d.add(box(1.5, H - Y + 3, 7.6, 0.08), PANEL, WOOD, x, (H + Y) / 2 + 1.2, 3.8, { g: 1 }); d.add(box(2.2, 1.0, 8.4, 0.12), GOLD, METAL, x, H - 0.4, 4.2); d.add(box(2.0, 1.4, 8.2, 0.1), PANEL, WOOD, x, Y + 0.7, 4.1, { g: 0 }); }
    for (let i = 0; i < n; i++) { const x = X0 + (i + 0.5) * w, t = [0, 1, 2, 1, 0, 2, 1, 0][i]; for (const e of [-1, 1]) { panel(d, x + e * 4.1, 5.2, 7.6, 7.6, 11); d.add(ball(8), GOLD, METAL, x + e * 1.0, 5.4, 11.9, { s: 0.3 }); }
      if (t === 0) { d.at(x, Y + 0.2, 6.6, {}, () => { for (const [a, b] of T.lattice(d.k, w - 1.6, 26, 5.4, 1.85)) if (r() < 0.93) lie.push([x + a, Y + 0.2 + b, 6.4]); }); d.add(box(w - 1.5, 0.7, 7, 0.05), PANEL, WOOD, x, Y + 26.6, 3.5, { g: 0 }); up.push([x, Y + 27, 4.6]); rows[i % 3].push([x, Y + 27, 4.4]); d.add(box(w - 1.5, 0.5, 6.6, 0.05), PANEL, WOOD, x, Y + 32, 3.3, { g: 0 }); T.cups(d, x, Y + 32.3, 3.6, 12, 2, 3); }
      if (t === 1) for (let q = 0; q < 8; q++) { d.add(box(w - 1.5, 0.45, 6.8, 0.04), 0x5e3c2a, WOOD, x, Y + 0.4 + q * 4.45, 3.4, { g: 0 }); rows[(q * 2 + i) % 3].push([x, Y + 0.62 + q * 4.45, 4.5]); }
      if (t === 2) { d.pin(x, Y + 17.6, 0.6, w - 1.6, 34, T.MIRRORED.map((v, j) => j === 0 ? 180 + i * 60 : j === 2 ? 150 : v), {}); for (let q = 0; q < 4; q++) { const y = Y + 2.4 + q * 6.0; d.glass(box(w - 1.6, 0.25, 4.6, 0.02), x, y, 3.2, { c: 0xdfeef0 }); d.light(box(w - 1.8, 0.14, 0.2, 0.02), 0xffc27a, 1.5, x, y - 0.05, 0.9); for (let b = 0; b < 11; b++) d.add(T.spirit(floor(r() * 4)), T.SPIRITS[floor(r() * 9)], GLAZE, x - 6.9 + b * 1.36 + (r() - 0.5) * 0.3, y + 0.13, 3.0 + (r() - 0.5) * 1.6, { s: 1.12, tint: (a, b, c) => 1.25 }); }
        d.add(box(0.8, 27, 0.8, 0.1), GOLD, METAL, x - 7.4, Y + 17, 1.2); d.add(box(0.8, 27, 0.8, 0.1), GOLD, METAL, x + 7.4, Y + 17, 1.2); d.add(tube(Array.from({ length: 13 }, (_, k) => [x - 7.4 * cos(k / 12 * PI), Y + 30.4 + 4.4 * sin(k / 12 * PI), 1.2]), 0.42, 14, 5), GOLD, METAL); d.at(x, Y + 35.6, 1.4, {}, () => { d.add(lathe([[0, 0.5], [0.8, 0.3], [1.0, 0]], 12), GOLD, METAL, 0, 0, 0, { rx: PI / 2 }); }); } }
    // the cornice, a painted frieze on it, the clock over the middle
    d.add(box(n * w + 3, 5.2, 8.6, 0.1), PANEL, WOOD, X0 + n * w / 2, H + 2.6, 4.3, { g: 0 }); moulded(d, X0 + n * w / 2, H + 0.4, n * w + 3.4, 8.6, 0.6); moulded(d, X0 + n * w / 2, H + 5.6, n * w + 5, 8.0, 1.1, 0x6a4028, WOOD, 1.8); moulded(d, X0 + n * w / 2, H + 4.6, n * w + 3.8, 8.7, 0.35); for (let i = 0; i < 3; i++) d.pin(X0 + 22.7 + i * 45.3, H + 2.6, 8.64, 45.3, 2.9, T.VINES);
    d.at(X0 + n * w / 2, H + 11.6, 6, {}, () => { d.add(T.front('clock house', S => { S.moveTo(-9, -6); S.lineTo(9, -6); S.lineTo(9, -4.6); S.quadraticCurveTo(6.6, -4.2, 6.2, 0); S.absarc(0, 0, 6.2, 0, PI, false); S.quadraticCurveTo(-6.6, -4.2, -9, -4.6); }, 2.6, 10), 0x5a3524, WOOD, 0, 0, 0, { g: 0 }); d.add(once('clock ring', () => new THREE.TorusGeometry(4.9, 0.4, 8, 30)), GOLD, METAL, 0, 0, 1.4); d.disc(0, 0, 1.45, 4.8, T.CLOCK); });
    d.at(X0 + 3.1 * w, 0, 21, {}, () => 0);
  });
  d.at(LEFT - 14.2, 0, X0 + 1.0 * w, { ry: -PI / 2 }, () => T.ladder(d, 47, 6));
  const W3 = (l) => l.map(([x, y, z]) => [LEFT - z, y, x, -PI / 2]); g.add(d.mesh(L, 'the wall of wine', { shadow: false })); g.add(T.many(T.lying(), L.kit, 'bottles lying', W3(lie).map((p, i) => [...p, T.FOILS[(i * 7 + (i >> 3)) % 8]]), { shadow: false })); rows.forEach((l, i) => { if (l.length) g.add(T.many(T.shelfful(w - 2, i + 1), L.kit, 'bottles standing', W3(l), { shadow: false })); }); return g;
}
// ---------------------------------------------------------------- the bar itself
function bar(L, r) {
  const A = 40, B = 168, Z = (A + B) / 2, len = B - A, d = new T.Goods(612), e = new T.Goods(613);
  d.add(box(6.8, 9.8, len, 0.05), PANEL, WOOD, 52.2, 4.9, Z, { g: 2 }); d.at(48.8, 0, Z, { ry: -PI / 2 }, () => { for (let i = 0; i < 16; i++) panel(d, -len / 2 + (i + 0.5) * 8, 3.4, 7.8, 5.0, 0, 0x5a3626); for (let i = 0; i < 21; i++) d.pin(-len / 2 + (i + 0.5) * len / 21, 7.85, 0.12, len / 21, len / 42, T.MAJOLICA); moulded(d, 0, 6.2, len, 0.3, 0.45); moulded(d, 0, 9.5, len, 0.4, 0.45); d.add(box(len, 1.0, 0.8, 0.05), 0x2c2320, WOOD, 0, 0.5, 0.2, { g: 0 }); });
  d.at(48.8, 9.8, A - 0.05, { ry: PI }, () => panel(d, -3.4, -5, 6.6, 9.4, 0, 0x5a3626)); d.add(rbox(10.6, 0.9, len + 1.6, 0.3), 0x74452a, WOOD, 52, 10.2, Z, { g: 2 }); d.add(tube([[46.3, 2.0, A + 1], [46.3, 2.0, Z], [46.3, 2.0, B - 1]], 0.3, 2, 8), T.BRASS, METAL); for (let z = A + 4; z < B; z += 12) d.add(T.front('rail foot', S => { S.moveTo(-1.3, -0.3); S.lineTo(1.3, -0.3); S.lineTo(1.3, 0.3); S.lineTo(-1.3, 0.3); }, 0.4), T.BRASS, METAL, 47.6, 2.0, z);
  const Y = 10.65, on = (z, x, ry, f) => e.at(x, Y, z, { ry }, f); on(70, 53, -PI / 2, () => T.espresso(e)); on(88, 53.6, -PI / 2, () => T.taps(e)); on(98.5, 51.6, 0, () => T.cakeStand(e)); on(113.5, 51, 0, () => T.lemons(e)); on(121, 53.4, 0, () => T.iceBucket(e)); on(154.6, 50.6, 0, () => T.lemons(e, 6, 0xd8573a)); on(76.6, 50.4, 0, () => T.cups(e, 0, 0, 0, 2, 3, 3));
  for (let i = 0; i < 9; i++) on(127.5 + i * 1.15, 54.6 + 0.5 * sin(i * 2), 0.3 * i + PI / 2, () => T.standing(e, i * 5, i * 3)); on(141, 54, 0, () => { for (const [a, b, n] of [[0, 0, 9], [0.2, 3.4, 6]]) for (let i = 0; i < n; i++) T.plate(e, a, b, 1.42, 0xf4f3ee, i * 0.17); });
  on(148.5, 53, PI / 2, () => { e.add(rboxLite(4.4, 2.2, 3.6, 0.4), 0x3a2c28, METAL, 0, 1.1, 0); e.add(rboxLite(4.0, 1.6, 1.2, 0.3), T.BRASS, METAL, 0, 2.9, 0.9); e.add(box(2.6, 0.9, 0.2, 0.05), 0xf2ead2, PAPER, 0, 3.0, 0.2); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) e.add(ball(6), 0xf4f0e4, GLAZE, -1.4 + a * 0.7, 1.6 + b * 0.28, -1.2 - b * 0.4 + 0.5, { s: 0.22 }); });
  for (const [z, x, c] of [[50, 49.4, 0x7c1c2c], [59, 49.6, 0xd8a03a], [98, 49.4, 0x7c1c2c], [128, 49.2, 0xe9d58c], [137, 49.4, 0x7c1c2c]]) on(z, x, 0, () => T.wineglass(e, 0, 0, c)); on(165.4, 53, -PI / 2 - 0.3, () => { e.pin(0, 1.0, 0, 1.5, 2.1, T.COVER, { rx: -0.25 }); });
  const f = new T.Goods(614); for (const z of GLOBES) f.at(52.4, Y, z, {}, () => T.globes(f));
  for (const z of [44, 62, 76, 94, 109, 124, 139, 155]) on(z, 49.3, 0, () => T.candle(e));
  const counter = d.mesh(L, 'the bar'), g = new THREE.Group(); g.add(e.mesh(L, 'on the bar'), f.mesh(L, 'lamps on the bar', { shadow: false })); g.name = 'on the bar and over it'; return { counter, on: g };
}
// ---------------------------------------------------------------- the rest of the left side: green panels, a long red bench; over everything pilasters, blind arches, pictures in gilt frames between two-armed lamps
function picture(d, x, y, w, h, rect, z = 0) { d.at(x, y, z, {}, () => { const t = 1.1; for (const e of [-1, 1]) { d.add(box(t, h + 2 * t, 0.9, 0.25), GOLD, METAL, e * (w + t) / 2, 0, 0.45); d.add(box(w + 2 * t, t, 0.9, 0.25), GOLD, METAL, 0, e * (h + t) / 2, 0.45); } d.pin(0, 0, 0.35, w, h, rect); }); }
function leftside(L, r) {
  const d = new T.Goods(621); left(d, () => {
    for (const [a, b] of [[Z0, 35], [173, FRONT]]) { const n = Math.round((b - a) / 10.6), w = (b - a) / n; for (let i = 0; i < n; i++) panel(d, a + (i + 0.5) * w, 7.6, w - 0.6, 11.4); moulded(d, (a + b) / 2, 14.2, b - a, 0.6, 0.8, 0x6a4028, WOOD, 0.9); moulded(d, (a + b) / 2, 0.8, b - a, 0.3, 1.6, 0x24302c, WOOD, 0.5); }
    // tall old mirrors over the bench
    for (const x of [-56, -17, 22]) d.at(x, 0, 0, {}, () => { d.pin(0, 27, 0.5, 13, 20, [T.MIRRORED[0] + 312 + x * 3, T.MIRRORED[1], 62, 95]); for (const e of [-1, 1]) d.add(box(1.0, 21, 0.9, 0.25), GOLD, METAL, e * 7, 27, 0.5); d.add(box(15, 1.0, 0.9, 0.25), GOLD, METAL, 0, 16.6, 0.5); d.add(tube(Array.from({ length: 11 }, (_, i) => [-7 * cos(i / 10 * PI), 37.2 + 3.4 * sin(i / 10 * PI), 0.5]), 0.6, 12, 6), GOLD, METAL); });
    for (const x of [-36.5, 2.5]) d.at(x, 26, 0, {}, () => T.sconce(d)); d.at(-31, 0, 0, {}, () => { d.add(rboxLite(126, 3.6, 7.6, 0.9), T.WINE, CLOTH, 0, 2.42, 4.4); d.add(rboxLite(126, 6.8, 2.2, 0.8), T.WINE, CLOTH, 0, 7.4, 1.3); for (let i = 0; i < 26; i++) d.add(ball(5), 0x5a1822, CLOTH, -62 + i * 4.96, 8.2, 2.45, { s: 0.2 }); d.add(box(126, 0.9, 2.4, 0.2), 0x6a4028, WOOD, 0, 11.1, 1.2, { g: 0 }); });
    // the waiters' door into the kitchen, a round pane in it
    d.at(189, 0, 0, {}, () => { d.add(box(14, 24.6, 0.8, 0.1), 0x3a2a22, WOOD, 0, 12.3, 0.4, { g: 1 }); for (const e of [-1, 1]) { d.add(box(5.6, 22, 0.5, 0.05), 0x3f6a5a, WOOD, e * 2.95, 11.2, 1.0, { g: 1 }); d.add(once('door ring', () => new THREE.TorusGeometry(1.5, 0.24, 6, 20)), T.BRASS, METAL, e * 2.95, 16, 1.3); d.light(once('door pane', () => new THREE.CircleGeometry(1.45, 20)), 0xffdca8, 1.1, e * 2.95, 16, 1.28); d.add(box(4.4, 3, 0.1, 0.02), T.BRASS, METAL, e * 2.95, 2.4, 1.3); } });
    // the upper wall
    for (const x of COLS) { d.add(box(3.2, CEIL - 56, 1.2, 0.1), CREAM, FLAT, x, (CEIL + 56) / 2, 0.6, { v: 0 }); d.add(box(4.2, 1.6, 2.0, 0.2), CREAM, FLAT, x, CEIL - 9.6, 1.0); d.add(box(4.2, 1.8, 1.8, 0.2), CREAM, FLAT, x, 55.6, 0.9); d.at(x, 68, 1.2, {}, () => T.sconce(d)); } moulded(d, 60, 54.8, 306, 0.5, 0.9, CREAM, FLAT, 0.8);
    WINS.forEach((x, i) => { d.add(T.front('blind arch', S => { const a = BAY / 2 - 1.7; S.moveTo(-a, 0); S.lineTo(a, 0); S.lineTo(a, -13); S.absellipse(0, -13, a - 1.2, 11.6, 0, PI, false); S.lineTo(-a, -13); }, 0.7, 10), CREAM, FLAT, x, CEIL - 8.6, 0.4, { v: 0 }); const [a, b, n] = [[21, 14.4, 0], [12.5, 15.5, 3], [21, 14.4, 1], [12.5, 15.5, 4], [12.2, 15.1, 2], [21, 14.4, 0], [12.5, 15.5, 3], [21, 14.4, 1]][(i + 2) % 8]; if (x > 90 && x < 118) return; picture(d, x, 70, a, b, T.PAINTING(n), 0.1); });
  }); return d.mesh(L, 'the left wall', { shadow: false });
}
// ---------------------------------------------------------------- the kitchen: what one sees of it over the counter where the plates are passed. x to the right as one looks at it, z toward whoever looks
function kitchen(L, r) {
  const face = (d, f) => d.at(0, 0, FRONT, { ry: PI }, f), d = new T.Goods(631), e = new T.Goods(632), h = new T.Goods(633), X = -45.5;
  face(d, () => {
    d.add(box(53, 8.3, 4.6, 0.05), PANEL, WOOD, X, 4.15, -1.6, { g: 0 }); for (let i = 0; i < 10; i++) for (const y of [2.85, 5.5]) d.pin(X - 26.5 + (i + 0.5) * 5.3, y, 0.75, 5.3, 2.65, T.MAJOLICA); moulded(d, X, 7.25, 53, 0.9, 0.7); moulded(d, X, 0.8, 53, 0.9, 1.4, 0x2c2320, WOOD, 0.5); d.add(rbox(53.4, 0.9, 8.6, 0.25), MARBLE, GLAZE, X, PASS - 0.45, -1.2, { v: 0.3 });
    // the two piers: today's dishes, the wines
    d.add(box(14.6, 27, 3, 0.1), MOSS, WOOD, -11.7, 13.5, -1.4, { g: 1 }); d.add(box(8, 27, 3, 0.1), MOSS, WOOD, -76, 13.5, -1.4, { g: 1 }); for (const [x, y, w, k2, rect] of [[-11.7, 16.6, 10.8, 14.4, T.MENU], [-76, 16.6, 6.6, 11.3, T.WINES]]) { for (const q of [-1, 1]) { d.add(box(0.8, k2 + 1.6, 0.8, 0.1), 0x8a5a36, WOOD, x + q * (w + 0.8) / 2, y, 0.4, { g: 1 }); d.add(box(w + 1.6, 0.8, 0.8, 0.1), 0x8a5a36, WOOD, x, y + q * (k2 + 0.8) / 2, 0.4, { g: 0 }); } d.pin(x, y, 0.35, w, k2, rect); } panel(d, -11.7, 4.6, 13, 6.4, 0.1); d.at(-11.7, 25.2, 0.2, {}, () => { d.add(tube([[0, 0, 0], [0, 1.2, 1.2], [0, 1.0, 2.6]], 0.14, 8, 5), T.BRASS, METAL); d.add(T.front('pic lamp', S => { S.absarc(0, 0, 0.7, 0, PI, false); }, 7, 6), T.BRASS, METAL, 0, 0.5, 2.6, { ry: PI / 2 }); });
    // the board over the opening, the name in gold
    d.add(box(76, 10, 4, 0.1), MOSS, WOOD, -42.4, 32, -1.6, { g: 0 }); moulded(d, -42.4, 27.4, 76.4, 0.6, 0.9); moulded(d, -42.4, 36.4, 77, 0.8, 0.7); moulded(d, -42.4, 37.4, 78, 0.9, 1.4, 0x6a4028, WOOD, 1.4); d.pin(X, 32, 0.46, 56, 7, T.SIGN); for (const q of [-1, 1]) d.add(box(0.5, 7.8, 0.5, 0.1), GOLD, METAL, X + q * 28.3, 32, 0.5); for (const y of [28.2, 35.8]) d.add(box(57, 0.5, 0.5, 0.1), GOLD, METAL, X, y, 0.5);
    for (const x of [-72.2, -18.8]) d.add(box(1.0, 16.4, 4.4, 0.1), 0x6a4028, WOOD, x, 19.2, -1.4, { g: 1 });
    // slips with orders on a rail, plates that wait
    d.add(box(50, 0.3, 0.3, 0.05), T.STEEL, METAL, X, 25.8, 0.6); for (let i = 0; i < 12; i++) d.pin(X - 23 + i * 3.7 + (r() - 0.5) * 1.6, 24.9, 0.8, 1.35, 1.7, T.SLIP(i * 5 + (i >> 2)), { rz: (r() - 0.5) * 0.16 }); [[-66, 4], [-60.4, 0], [-28.6, 1], [-25.0, 7]].forEach(([x, n]) => d.at(x, PASS, -0.4, {}, () => T.dish(d, 0, 0, n, 1.5))); d.at(-21.4, PASS, 1.2, {}, () => { d.add(lathe([[0.9, 0], [0.86, 0.3], [0.5, 0.75], [0, 0.85]], 14), T.BRASS, METAL); d.add(ball(6), T.BRASS, METAL, 0, 0.95, 0, { s: 0.16 }); }); d.at(-54.6, PASS, -3, {}, () => { for (let i = 0; i < 11; i++) T.plate(d, 0, 0, 1.4, 0xf4f3ee, i * 0.17); }); d.at(-39.6, PASS, -3.4, {}, () => { d.add(lathe([[0, 0], [0.8, 0], [0.9, 1.6], [0.8, 1.6], [0, 0.3]], 12), 0xe9e6de, GLAZE); for (let i = 0; i < 7; i++) { const a = i * 0.9; d.add(box(0.14, 3.0, 0.14, 0.03), [0xb98a54, T.STEEL][i % 2], i % 2 ? METAL : WOOD, 0.4 * cos(a), 2.0, 0.4 * sin(a), { rz: -0.24 * cos(a), rx: 0.24 * sin(a) }); } });
  });
  // copper lamps that keep the plates warm
  face(h, () => { for (let i = 0; i < 7; i++) h.at(X - 21 + i * 7, 18.0, 0.8, {}, () => T.pendant(h, 9.1, { c: T.COPPER, R: 1.25 })); });
  // ---- the room behind
  face(e, () => {
    const back = -48.5, wall = (w, y0, y1, x, y, z, ry, c) => e.add(new THREE.PlaneGeometry(w, y1 - y0, 6, 4), c, GLAZE, x, (y0 + y1) / 2, z, { ry, v: 0 }); wall(76, 0, 33, X + 3, 0, back, 0, 0xe4ddcc); wall(46, 0, 33, -79.5, 0, -25, PI / 2, 0xdcd4c4); wall(46, 0, 33, -4.8, 0, -25, -PI / 2, 0xdcd4c4); e.add(new THREE.PlaneGeometry(76, 48).rotateX(PI / 2), 0xd8d2c4, FLAT, -42.4, 33, -25, { v: 0 }); e.add(new THREE.PlaneGeometry(76, 48).rotateX(-PI / 2), 0x7d9488, GLAZE, -42.4, 0.06, -25, { v: 0 });
    // the joints of its tiles
    for (let y = 2.5; y < 26; y += 2.5) e.add(box(76, 0.1, 0.06, 0.01), 0xbdb5a4, FLAT, -42.4, y, back + 0.04, { v: 0 }); for (let x = -78; x < -6; x += 2.5) e.add(box(0.1, 25, 0.06, 0.01), 0xbdb5a4, FLAT, x, 12.5, back + 0.04, { v: 0 });
    // the range under its hood
    e.at(-39, 0, back + 6.5, {}, () => { e.add(box(27, 8.6, 11, 0.1), T.STEEL, METAL, 0, 4.6, 0, { g: 0 }); e.add(box(27.4, 0.5, 11.6, 0.1), 0x3a3e44, METAL, 0, 9.0, 0); e.add(box(27, 1.5, 0.4, 0.05), 0x8d979d, METAL, 0, 7.8, 5.7); for (let i = 0; i < 9; i++) e.add(once('knob', () => new THREE.CylinderGeometry(0.36, 0.36, 0.5, 10).rotateX(PI / 2)), i % 3 ? 0x23262b : 0x8c2a30, GLAZE, -11 + i * 2.75, 7.8, 6.0); for (const x of [-7, 7]) { e.add(box(11.6, 5.2, 0.4, 0.06), 0x9aa4a9, METAL, x, 3.8, 5.65); e.add(box(9.6, 0.4, 0.5, 0.1), 0xd2d8da, METAL, x, 5.9, 6.1); e.add(box(7, 2.4, 0.1, 0.02), 0x1f1a18, GLAZE, x, 3.6, 5.9); }
      T.pot(e, -9, 9.3, 1.6, 2.4, 3.4); T.pot(e, -2.4, 9.3, -2, 2.0, 2.4, T.COPPER); T.pan(e, 9.4, 9.3, 1.4, 1.8, T.IRON, { ry: -0.2 }); for (const [x, z] of [[-9, 1.6], [3.6, 2.0], [9.4, 1.4]]) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; e.light(lathe([[0, 0], [0.16, 0.12], [0, 0.6]], 5), i % 3 ? 0x5f9cff : 0xffa050, 1.6, x + 1.5 * cos(a), 9.05, z + 1.5 * sin(a)); }
      e.add(once('hood', () => { const g = new THREE.CylinderGeometry(8.5, 21, 7.4, 4, 1, true).rotateY(PI / 4).scale(1, 1, 0.52); return g; }), 0xc9d0d3, METAL, 0, 25.6, 0.6, { v: 0.3 }); e.add(box(29.8, 1.4, 15.6, 0.1), 0xaeb7bb, METAL, 0, 21.4, 0.6, { g: 0 }); e.add(box(12, 5, 6.2, 0.1), 0xb9c1c5, METAL, 0, 31, 0.6); e.light(box(24, 0.2, 2.2, 0.02), 0xfff2dc, 1.7, 0, 20.7, 1.6); e.add(box(27, 0.3, 0.3, 0.05), T.STEEL, METAL, 0, 19.4, -5.4); for (let i = 0; i < 8; i++) e.add(i % 2 ? box(0.24, 3.6, 0.12, 0.03) : box(0.2, 3.0, 0.12, 0.03), T.STEEL, METAL, -11.6 + i * 3.3, 17.6, -5.3); });
    // shelves of steel left and right of it, lists on the wall
    e.at(-20.5, 0, back + 3.6, {}, () => { T.rack(e, 9.4, 6, 26, [3, 9.5, 16, 22]); for (const [x, y, n] of [[-2.8, 9.6, 10], [0.4, 9.6, 7], [3.2, 9.6, 12]]) e.at(x, y, 0.4, {}, () => { for (let i = 0; i < n; i++) T.plate(e, 0, 0, 1.35, 0xf4f3ee, i * 0.18); }); T.pot(e, -2.6, 3.1, 0.4, 1.8, 3.2); T.pot(e, 2.0, 3.1, 0.4, 2.0, 2.6); for (let i = 0; i < 4; i++) e.add(rboxLite(2.0, 2.4, 3.6, 0.3), [0xe9e6de, 0xcfd9da][i % 2], GLAZE, -3.4 + i * 2.3, 17.4, 0.2); for (let i = 0; i < 6; i++) e.add(lathe([[0, 0], [0.6, 0], [0.66, 1.9], [0.5, 2.1], [0, 2.1]], 10), [0xc23a2c, 0xe0c060, 0x7fa05a, 0xd9d2c0][i % 4], GLAZE, -3.6 + i * 1.45, 22.1, 0.4); });
    e.at(-57.5, 0, back + 0.1, {}, () => { for (const [x, y, n] of [[-1.6, 17.4, 0], [3.6, 17.0, 1]]) { e.add(box(4.6, 6.3, 0.2, 0.05), 0x9a7048, WOOD, x, y, 0.1); e.pin(x, y - 0.1, 0.25, 4.1, 5.6, T.LIST(n)); e.add(box(1.6, 0.6, 0.3, 0.1), T.STEEL, METAL, x, y + 2.9, 0.35); } });
    // the oven in the corner, its mouth toward the hall; a peel leans on it, wood lies under it
    e.at(-65.6, 0, -34.5, { ry: PI }, () => T.oven(e)); e.at(-53.2, 0, -25, { rx: -0.22, rz: 0.05 }, () => { e.add(box(0.5, 20, 0.5, 0.1), 0xc79a62, WOOD, 0, 10, 0, { g: 1 }); e.add(box(5.2, 6.2, 0.3, 0.1), 0xd2a970, WOOD, 0, 23, 0, { g: 1 }); }); for (let i = 0; i < 13; i++) e.add(once('log', () => new THREE.CylinderGeometry(0.9, 0.9, 5.6, 7).rotateX(PI / 2)), [0x6a4a30, 0x7d5838, 0x5a3e28][i % 3], WOOD, -60.6 - (i % 6) * 1.9 - (i > 5 ? 0.9 : 0), 0.95 + floor(i / 6) * 1.6, -21.6, { rz: i });
    // the table in the middle where the dough is made
    e.at(-40, 0, -21, {}, () => { e.add(rbox(27, 0.7, 8.6, 0.15), 0xd8d4ca, GLAZE, 0, 8.7, 0, { v: 0.2 }); for (const x of [-12.6, 12.6]) for (const z of [-3.4, 3.4]) e.add(box(0.7, 8.4, 0.7, 0.1), T.STEEL, METAL, x, 4.2, z); e.add(box(25, 0.4, 7, 0.05), T.STEEL, METAL, 0, 2.6, 0); T.pot(e, -8, 2.8, 0, 2.3, 3); T.pot(e, 6, 2.8, 0, 2.6, 2.4, T.COPPER); for (let i = 0; i < 5; i++) e.add(ball(10), 0xf0e4cc, CLOTH, -11 + i * 2.3, 9.5, 1.6 - (i % 2) * 0.9, { sx: 0.95, sy: 0.55, sz: 0.95 }); e.add(box(7, 0.5, 5, 0.1), 0xb98452, WOOD, 3.4, 9.3, 0.6, { g: 0 }); for (let i = 0; i < 9; i++) e.add(ball(7), i % 4 ? 0xc8322a : 0x4f8a3c, GLAZE, 1.4 + (i % 5) * 1.0, 9.9, -0.4 + floor(i / 5) * 1.6, { s: 0.55 }); e.at(9.6, 9.05, 0.4, {}, () => T.lemons(e, 7, 0xc8322a)); e.add(lathe([[0, 0], [1.4, 0], [1.9, 1.3], [1.8, 1.3], [1.3, 0.3], [0, 0.3]], 14), T.STEEL, METAL, -13 + 24, 9.05, -2.4); });
    // pans over it on a rail
    e.add(box(26, 0.35, 0.35, 0.08), T.IRON, METAL, -40, 27.4, -21); for (const x of [-52, -28]) e.add(box(0.25, 5.8, 0.25, 0.05), T.IRON, METAL, x, 30.2, -21); for (let i = 0; i < 8; i++) { const R = [1.9, 1.5, 2.2, 1.3, 1.8, 1.6, 2.0, 1.4][i]; e.at(-51 + i * 3.2, 27.2 - 3.05 * R, -21, { rx: -PI / 2, rz: 0 }, () => T.pan(e, 0, 0, 0, R, i % 3 === 1 ? T.IRON : T.COPPER)); }
    for (const x of [-60, -40, -20]) e.light(box(12, 0.3, 1.6, 0.05), 0xfff4e2, 2.0, x, 32.7, -12);
  });
  d.at(4.2, 0, FRONT + 25, { ry: -PI / 2 }, () => { d.add(new THREE.PlaneGeometry(50, 34, 6, 4), PLASTER, FLAT, 0, 17, 0, { v: 0 }); for (let i = 0; i < 4; i++) panel(d, -18.6 + i * 12.4, 6.6, 12, 12, 0, MOSS); moulded(d, 0, 13.4, 50, 0.5, 0.7, 0x6a4028, WOOD, 0.8); picture(d, -10, 23, 12, 14.8, T.PAINTING(3), 0.1); });
  const front = d.mesh(L, 'the front of the kitchen'); front.userData.big = true; return { front, room: e.mesh(L, 'the kitchen', { shadow: false }), lamps: h.mesh(L, 'lamps over the plates', { shadow: false }) };
}
// ---------------------------------------------------------------- over the kitchen: a floor with tables, and the landing the stair comes up to
function loft(L) {
  const d = new T.Goods(642); d.add(box(LEFT - 4.4, 1.6, Z1 - FRONT, 0.05), 0x7a5236, WOOD, (LEFT + 4.4) / 2, GAL + 0.4, (Z1 + FRONT) / 2, { g: 0 }); d.add(box(4.4 - EDGE, 1.6, 12.4, 0.05), 0x7a5236, WOOD, (4.4 + EDGE) / 2, GAL + 0.4, Z1 - 6.2, { g: 0 }); d.add(box(4.4 - EDGE, 3.6, 1.0, 0.1), MOSS, WOOD, (4.4 + EDGE) / 2, GAL - 1.4, Z1 - 12.2, { g: 0 }); d.add(box(1.0, 5, 38, 0.1), MOSS, WOOD, 4.6, GAL - 1.6, FRONT + 19, { g: 2 });
  far(d, () => { d.at(-42, 0, 0, {}, () => { moulded(d, 0, 50, 74, 0.6, 1.0, 0x6a4028, WOOD, 0.8); for (let i = 0; i < 7; i++) panel(d, -31.8 + i * 10.6, 43.4, 10, 12, 0, 0x5a3626); picture(d, -22, 66, 21, 14.4, T.PAINTING(1), 0.1); picture(d, 0, 66, 12.5, 15.5, T.PAINTING(4), 0.1); picture(d, 21, 66, 21, 14.4, T.PAINTING(0), 0.1); for (const x of [-34.6, -8.4, 8.4, 34.6]) d.at(x, 66, 0, {}, () => T.sconce(d)); }); });
  const g = new THREE.Group(), f = 13; g.add(d.mesh(L, 'the floor over the kitchen', { shadow: false })); g.add(T.many(T.railing(f), L.kit, 'railing', [...[0, 1, 2, 3, 4, 5].map(i => [LEFT - 1 - (i + 0.5) * f * 0.97, GAL + 1.2, FRONT + 0.4, PI]), ...[0, 1, 2].map(i => [EDGE + (i + 0.5) * f, GAL + 1.2, Z1 - 12, PI])], { shadow: false })); return g;
}
// ---------------------------------------------------------------- the end beside the stair: where one is received and hangs up one's coat; the door out into the street, both its wings open
function entry(L) {
  const d = new T.Goods(643), e = new T.Goods(644), leaf = (w = 11.4, h = 19) => { for (const x of [0.6, w - 0.6]) e.add(box(1.2, h, 0.9, 0.08), 0x3f6a5a, WOOD, x, h / 2, 0, { g: 1 }); for (const [y, t] of [[1.1, 2.2], [6.6, 1.2], [h - 0.6, 1.2]]) e.add(box(w - 2.2, t, 0.8, 0.06), 0x3f6a5a, WOOD, w / 2, y, 0, { g: 0 }); e.add(box(w - 3.4, 2.8, 0.7, 0.1), 0x4a7a68, WOOD, w / 2, 4.1, 0, { g: 0 }); e.add(box(0.4, 11, 0.4, 0.05), 0x3f6a5a, WOOD, w / 2, 12.6, 0, { g: 1 }); e.glass(box(w - 2.4, 11, 0.1, 0.01), w / 2, 12.6, 0); for (const q of [-1, 1]) e.add(tube([[w - 1.6, 8.4, q * 0.5], [w - 1.6, 8.6, q * 1.1], [w - 1.6, 12.4, q * 1.1], [w - 1.6, 12.6, q * 0.5]], 0.16, 10, 6), T.BRASS, METAL); };
  far(e, () => {
    for (let i = 0; i < 3; i++) panel(e, 25.0 + i * 11.2, 6.6, 10.8, 12, 0, MOSS); moulded(e, 36.2, 13.4, 34.4, 0.5, 0.7, 0x6a4028, WOOD, 0.8); moulded(e, 36.2, 0.6, 34.4, 0.3, 1.2, 0x24302c, WOOD, 0.5); for (const x of [23.4, 49.4]) e.at(x, 23, 0, {}, () => T.sconce(e)); picture(e, 36.4, 24, 9.6, 12.2, T.PAINTING(3), 0.1); picture(e, 44.4, 21.6, 4.2, 3.2, T.HOURS, 0.1); e.pin(28.4, 19.6, 0.2, 6.4, 2.4, T.UPSTAIRS); picture(e, 28.4, 25.2, 5.2, 3.9, T.THANKS, 0.1);
    // over the door: the lit sign, a pane like a fan with its bars, a curtain rail inside
    e.add(box(8.6, 3.5, 1.1, 0.1), 0xdfe6e0, METAL, 66, 31.1, 1.3); e.light(box(8.1, 3.1, 0.1, 0.01), 0x35c98a, 0.9, 66, 31.1, 1.84); e.pin(66, 31.1, 1.92, 8.0, 3.0, T.EXIT); e.add(box(24, 1.0, 1.6, 0.1), 0x3f6a5a, WOOD, 66, 19.4, -1.8, { g: 0 }); for (const a of [0.25, 0.5, 0.75]) { const c = cos(a * PI), h = sin(a * PI); e.add(tube([[66 + 2 * c, 19.8 + 1.7 * h, -1.8], [66 + 11.8 * c, 19.8 + 9.2 * h, -1.8]], 0.26, 2, 4), 0x26302e, METAL); } e.add(tube(Array.from({ length: 9 }, (_, i) => [66 + 2.2 * cos(i / 8 * PI), 19.8 + 1.9 * sin(i / 8 * PI), -1.8]), 0.26, 8, 4), 0x26302e, METAL);
    e.at(54.2, 0, -3.4, { ry: PI / 2 + 0.10 }, () => leaf()); e.at(77.8, 0, -3.4, { ry: PI / 2 - 0.10 }, () => leaf());
  });
  far(d, () => { d.at(39.0, 0, 8.4, {}, () => T.reception(d)); d.at(27.6, 0, 6.4, {}, () => T.coatStand(d)); d.at(51.0, 0, 3.0, {}, () => T.umbrellas(d)); }); d.at(-73.5, 0, 236, {}, () => T.lemonTree(d, 2)); d.at(-20.6, 0, 250.2, { ry: 1 }, () => T.lemonTree(d, 5, 15.5));
  return { stands: d.mesh(L, 'reception, coats, lemon trees'), rest: e.mesh(L, 'by the door', { shadow: false }) };
}
// ---------------------------------------------------------------- tables, chairs, what lies on them. Rows, but not ruled: chairs stand as they were left
const TABLES = Array.from({ length: 13 }, (_, j) => [-42, -51.5 + 19.5 * j]), BENCH = Array.from({ length: 5 }, (_, j) => [65.7, -56 + 19.5 * j]), SIT = 7.85, UP = GAL + 0.6;
function furnish(L, r) {
  const tables = [], chairs = [], seats = [], lights = [], kinds = [[], [], [], [], []], w = (a) => (r() - 0.5) * a, chair = (x, z, ry, y = 0) => { chairs.push([x + w(0.3), y, z + w(0.3), ry + w(0.24), 0xffffff]); return chairs[chairs.length - 1]; };
  // a table for two: what is on it says what they do there. along: they sit along the hall's own line, not across it
  const two = (x, z, kind, { along = false, y = 0, bench = false } = {}) => { const ry = along ? 0 : PI / 2, sx = sin(ry), cz = cos(ry); tables.push([x, y, z, w(0.05)]); kinds[kind].push([x, y + T.TOP, z, ry + w(0.05)]); for (const [i, e] of [[0, -1], [1, 1]]) { const pose = T.EATS[kind][i], d = pose ? SIT + 0.15 : 6.9 + (r() < 0.2 ? 1.6 : 0), a = ry + (e > 0 ? PI : 0); if (e > 0 && bench) { if (pose) seats.push([71 + 2.6, 0, z, a, pose]); continue; } const c = chair(x + e * sx * d, z + e * cz * d, a, y); if (pose) seats.push([x + e * sx * SIT, y, z + e * cz * SIT, a, pose]); } lights.push([x, y + T.TOP, z, y === 0 || z > FRONT]); };
  TABLES.forEach(([x, z], j) => two(x, z, [1, 3, 0, 2, 1, 0, 4, 3, 1, 2, 0, 4, 1][j])); BENCH.forEach(([x, z], j) => two(x, z, [2, 0, 1, 4, 0][j], { bench: true }));
  [[-70, WINS[1], 1], [-70, WINS[2], 0], [-70, WINS[3], 4], [-70, WINS[4], 2], [-70, WINS[5], 0], [-70, WINS[6], 3], [18, 219, 2], [42, 219, 4], [65, 219, 1]].forEach(([x, z, k]) => two(x, z, k, { along: true, y: UP }));
  const round = WINS.slice(1, 7).map(z => [-70, 0, z, 0]), lamp = new T.Goods(661); round.forEach(([x, , z], i) => { const on = i % 3 !== 1; for (const e of [-1, 1]) { chair(x, z + e * (on ? 7.35 : 6.4), e > 0 ? PI : 0); if (on) seats.push([x, 0, z + e * 7.25, e > 0 ? PI : 0, [['chat', 'wine'], [], ['hear', 'glee'], ['dine', 'chat'], [], ['wine', 'chat']][i][(e + 1) / 2]]); } });
  for (const z of [44, 62, 76, 94, 109, 124, 139, 155]) lights.push([49.3, 10.65, z, true]); [[1, 'wine'], [4, 'chat'], [5, 'hear'], [9, 'phone'], [12, 'sip']].forEach(([i, pose]) => seats.push([43.6, 3.5, 47 + i * 8.7, PI / 2, pose === 'phone' ? 'sit' : pose]));
  T.tableLamp(lamp); T.plate(lamp, 0, -2.3); T.plate(lamp, 0, 2.3); T.tumbler(lamp, 1.5, -1.5); T.tumbler(lamp, -1.5, 1.5); lamp.disc(0, 0.14, -2.3, 0.95, T.DISH(3), { rx: -PI / 2 }); lamp.disc(0, 0.14, 2.3, 0.95, T.DISH(1), { rx: -PI / 2 });
  const hardOnes = [T.many(T.clothTable(), L.kit, 'tables', tables), T.many(T.roundTable(), L.kit, 'round tables', round), T.many(T.chair(), L.kit, 'chairs', chairs)], soft = kinds.map((l, i) => { const d = new T.Goods(670 + i); T.laid(d, i); return d.set(L, 'laid tables', l, { shadow: false }); }); soft.push(lamp.set(L, 'table lamps', round.map(([x, , z]) => [x, T.TOP, z]), { shadow: false }));
  // (what stands in the light: X, Z, how wide, how long, how high, from where)
  const boxes = [[52, 104, 9, 130, 10.6, 0], [73, 104, 13, 136, 48, 0], [42, 231, 76, 52, 36, 0], [-70, 80, 25, 350, 2.6, 33.4], [-39, 247, 11, 6, 10, 0], ...tables.filter(t => !t[1]).map(([x, , z]) => [x, z, 10, 10, 3.4, 3.8]), ...round.map(([x, , z]) => [x, z, 7, 7, 0.4, 6.7]), ...chairs.filter(c => c[1] === 0).flatMap(([x, , z, a]) => [[x, z, 4.2, 4.2, 0.6, 3.8], [x - 2 * sin(a), z - 2 * cos(a), 4 * abs(cos(a)) + 0.5, 4 * abs(sin(a)) + 0.5, 5, 4.8]])];
  return { hard: hardOnes, soft, seats, lights, boxes };
}

// ---------------------------------------------------------------- the people (folk.js; their feet are a quarter of a metre before the middle of the seat)
const LADIES = ['blouseF', 'summerF', 'officeF', 'casualF', 'blouseF', 'summerF'], MEN = ['shirtM', 'officeM', 'casualM', 'officeM', 'shirtM', 'oldM'];
function people(W, at, s, seats, { guests, staff, seed }) {
  const put = (X, Y, Z, ry, own, go = 0) => { const p = at(X, Z); return [p.x, p.z, ry + PI / 4, go, 0, own, Y * s]; };
  if (guests) crowd(W, seats.map(([X, Y, Z, ry, pose], i) => put(X + 2.55 * sin(ry), Y + 0.1, Z + 2.55 * cos(ry), ry, { pose, who: (i % 2 ? MEN : LADIES)[floor(i / 2 + (i >> 3)) % 6] })), { seed: seed + 20, wear: 'office', cuts: 10 });
  // behind the bar, at the desk by the door, at the pass, one on his round under the gallery and one upstairs; cooks at the pass, at their table and at the range
  if (staff) crowd(W, [put(61.4, 0, 82, -PI / 2, { who: 'waiterM', pose: 'hands' }), put(61.4, 0, 131, -PI / 2 + 0.4, { who: 'waiterF', pose: 'back' }), put(-39, 0, 251.2, PI, { who: 'waiterF', pose: 'hands' }), put(26, 0, 198.6, 0.12, { who: 'waiterF', pose: 'tray' }), put(-54.4, 0, 70, 0, { who: 'waiterM' }, 1), put(-62.4, UP, 104, -PI / 2, { who: 'waiterM', pose: 'tray' }),
    put(48.6, 0, FRONT + 7.3, PI, { who: 'cook', pose: 'plate' }), put(33.6, 0, FRONT + 7.3, PI, { who: 'cook', pose: 'plate' }), put(41, 0, 232, PI, { who: 'cook', pose: 'plate' }), put(35.4, 0, 239.4, 0, { who: 'cook', pose: 'stir' })], { seed: seed + 30, wear: 'office', cuts: 6 });
}
// ---------------------------------------------------------------- candles: where the line comes in they burn, and upstairs; the others are dark until a tap lights them, always the next one ahead of the line,
// where one is looking, and at the end those over the kitchen. Z: how far along the hall the line is at each tap. CLOTHLIT: what one of them lights, the cloth round it, not as far as the way
const CLOTHLIT = { colour: 0xff9a48, reach: 2.4, k: 1.7 }, FIRE = (c, k) => once('trattoria flame ' + c + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
function candles(W, G, put, at, s, list, Z) {
  const m = FIRE(0xffc06a, 4.2), left = list.filter(q => q[3]).sort((a, b) => a[2] - b[2]), wait = Z.map((z) => { const i = left.findIndex(q => q[2] > z + 8); return i < 0 ? null : left.splice(i, 1)[0]; }).filter(Boolean), burn = [...list.filter(q => !q[3]), ...left]; const o = T.many(T.flame(), m, 'candles that burn', burn.map(([x, y, z]) => [x, y + T.FLAME - 0.42, z]), { shadow: false }); o.receiveShadow = false; put(o); for (const [x, y, z] of burn) { const p = at(x, z); G.next()(p.x, (y + T.FLAME) * s, p.z, 1.3, 0xffa850, 0.8); if (y < 20) W.lamp(p.x, p.z, { ...CLOTHLIT, on: true }); }
  return wait.map(([x, y, z], i) => { const f = new THREE.Mesh(T.flame(), m), p = at(x, z), lamp = W.lamp(p.x, p.z, CLOTHLIT), glow = G.next(), st = held({ k: 0 }); f.name = 'a candle'; f.visible = false; put(f, x, y + T.FLAME - 0.42, z);
    W.each((b, dt, t) => { glow(p.x, (y + T.FLAME) * s, p.z, 1.6, 0xffa850, st.k * (0.9 + 0.07 * sin(t * 6.3 + i) + 0.04 * sin(t * 14.9 + i * 2))); if (f.visible) f.rotation.z = 0.10 * sin(t * 5.1 + i * 2.3) + 0.06 * sin(t * 11.7 + i); });
    return () => { if (f.visible) return; f.visible = true; lamp.light(0.5); tween(0.45, (q) => { st.k = q; f.scale.setScalar(max(0.01, 1.25 * ease.back(q))); }); }; });
}
// ---------------------------------------------------------------- four plates the kitchen hands out: from the cook's side of the counter to the near edge
function plates(L, put) {
  return [[-55.5, 1], [-46.4, 3], [-36, 0], [-49.5, 5]].map(([x, n], i) => { const d = new T.Goods(680 + i); T.dish(d, 0, 0, n, 1.5); const o = d.mesh(L, 'a plate from the kitchen', { shadow: false }), z = FRONT + 4.6, st = held({ on: false }); put(o, -x, PASS, z); return () => { if (st.on) return; st.on = true; tween(0.55, (q) => { o.position.z = z - 5.0 * ease.out(q); }); }; });
}
// ---------------------------------------------------------------- the fire in the oven
function fire(W, put) {
  const g = new THREE.Group(); g.name = 'the fire'; for (const [x, z, h, w, c, k] of [[-1.9, 0.3, 5.4, 9, 0xff7a24, 3.0], [0.2, 0, 7.0, 11, 0xff9a3a, 3.4], [2.2, 0.4, 4.8, 8, 0xff7a24, 3.0], [-0.8, -0.5, 4.2, 7, 0xffd070, 4.2], [1.2, -0.5, 3.6, 6, 0xffd070, 4.2]]) { const f = new THREE.Mesh(T.flame(), FIRE(c, k)); f.position.set(x, 0, z); f.scale.set(w, h, w * 0.6); f.userData.h = h; g.add(f); }
  put(g, 65.6, T.OVEN.y + 1.1, FRONT + 34.5 - T.OVEN.R + 1.4); W.each((b, dt, t) => { g.children.forEach((f, i) => { f.scale.y = f.userData.h * (1 + 0.20 * sin(t * (5 + i) + i * 2) + 0.12 * sin(t * 13 + i * 5)); f.rotation.z = 0.10 * sin(t * (3.1 + i * 0.7) + i); }); });
}
