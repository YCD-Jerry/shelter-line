// The classroom of the high school of Itomori, early in the autumn, the sixth hour. The sun stands over the lake already and comes in
// low by three wide windows: it lies over the desks, climbs the wall beside the board, and one sees it in the air, where the chalk
// hangs. Out there the round water and the hills, the same as everywhere. On the board: the old words for the hour of dusk.
//
//   const C = yield* classroom(W, { x, z, k: 1.8, empty: [[0, 3]] });      with the light LESSON, as `keys: [[0, ...LESSON]]`
//
//   The room is 7.4 by 9.2 real metres and 3.0 high, everything times k. Its middle is at (x, z); +z the board, +x the windows. It is never turned.
//     empty          desks with nothing on them, [column from the window, row from the board]; the others are laid out for the lesson
//     out: false     no valley behind the windows (another place shows it already);  seen: [from, to], the beats in which one is in here
//     after: true    school is over: the desks are cleared, the chairs pushed in, all bags gone but hers
//     lake           which way the lake lies: 0 straight out of the windows, PI / 4 half way round to the board; trees: false: no trees of the yard before it
//     mood           what the light in here is changed to at another hour: { sky, haze, k, amb } (indoor.js), beams, bounce (off the floor onto the ceiling), cloth (what shines through the curtains): each [colour, k]; wax: how much of the windows the floor mirrors (1)
//   C.seat(c, r)     { x, y, z } of the seat of a chair         C.desk(c, r)   { x, y, z, ry }: the middle of a desk top (its near edge is toward -z)
//   C.L              the light in here (places/indoor.js): C.L.lit(material) for a notebook of your own
//   C.board          the blackboard, a mesh       C.curtain.userData.blow.value   how strongly the wind goes into the curtains (1; 0: not at all)
//   C.back           the wall with the shelves behind the last row: hidden by itself as soon as the camera looks in from behind it
import * as THREE from 'three';
import { Kit, box, rbox, rboxLite, lathe, craftMat, held, once, rng, METAL, GLAZE, WOOD, CLOTH, PAPER, PAINT as FLAT } from 'models/core.js';
import * as S from 'models/school.js';
import { groundMat } from '../engine/ground.js';
import { LOOK } from '../engine/look.js';
import { indoor } from './indoor.js';
import { spot, vale } from './vale.js';
import { leafy } from './canopy.js';

const PI = Math.PI, RAD = PI / 180, X = 37, Z = 46, H = 30, SILL = 9.5, HEAD = 26, BAY = 30.5, OPEN = 13.75;      // (decimetres: half the width, half the length, how high; the windows from, to, from one to the next, half of one)
// The sun 27 degrees high, coming from the windows and a little from behind the pupils
export const LESSON = [{ con: 1.2, sun: { colour: 0xffdba6, k: 7.0, x: 30 * Math.cos(28 * RAD), z: -30 * Math.sin(28 * RAD), y: 30 * Math.tan(27 * RAD) }, sky: 0xbac8e6, ground: 0x9c8e84, hemi: 0.88, air: 0xc9dcee, top: 0x6ea6e2, exposure: 1.06, bloom: 0.5, aces: 0.35, sat: 1.12, fog: [260, 1500],
  film: { zen: 0x3f82cc, mid: 0x8fc0ea, hor: 0xe4eef2, lit: 0xfffaf0, litK: 1.15, sh: 0x9db6da, sunC: 0xffeac0, sunE: 0.42, sunX: 0.88, sunZ: -0.47, cum: 0.75, heapAt: 0.1, heapWide: 1.6, high: 0.5, flare: 0.2, disc: 0 } },
{ shade: [0.88, 0.90, 1.08], shadeK: 0.95, lift: 0.12, grain: 0.05, air: 0.03, rim: [1, 0.9, 0.72], rimK: 0.45, cloud: 0, wind: 0.6, pool: 0.05, leak: 0.12, leakC: 0xffe2b0 }];

// parquet: squares of five strips, turned by turns, waxed, a little different in tone and tilt, worn pale where everybody walks
const PARQUET = (x, z, s) => `{ vec2 q = (p - vec2(${(500 + x).toFixed(3)}, ${(500 + z).toFixed(3)})) / ${s.toFixed(4)} + 600.0, i = floor(q / 3.0), f = fract(q / 3.0) * 3.0; bool v = mod(i.x + i.y, 2.0) > 0.5; vec2 g = v ? f.yx : f; float st = floor(g.y / 0.6), id = gH(i + vec2(st * 0.37 + 0.5, v ? 31.0 : 7.0)), a = g.x + id * 40.0, u = fract(g.y / 0.6) * 0.6;
  float px = fwidth(q.x) + fwidth(q.y), near = 1.0 - smoothstep(0.10, 0.5, px), mid = 1.0 - smoothstep(0.5, 1.6, px), grain = gN(vec2(a * 0.7, g.y * 9.0 + id * 30.0)) * 0.6 + gN(vec2(a * 2.2, g.y * 26.0 + id * 11.0)) * 0.4, worn = smoothstep(0.35, 0.75, gN(q * 0.09 + 3.0)) * 0.6 + 0.4 * gN(q * 0.5);
  c *= mix(vec3(0.72, 0.68, 0.70), vec3(1.20, 1.14, 1.02), mix(0.5, id, 0.25 + 0.75 * mid)) * (0.90 + mix(0.10, 0.22 * grain, near)); c = mix(c, c * vec3(1.16, 1.14, 1.12) + 0.012, 0.45 * worn);
  float e = min(min(g.x, 3.0 - g.x), min(u, 0.6 - u)); c *= 1.0 - 0.55 * gLine(e, 0.03) * near; rough = 0.30 + 0.16 * grain * near + 0.14 * worn; bump += (vec2(id, fract(id * 7.3)) - 0.5) * 0.030 * mid; }`;

const twin = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; const k = m.customProgramCacheKey(); c.customProgramCacheKey = () => k; return c; };
const EMPTY = (list, c, r) => list.some(q => q[0] === c && q[1] === r);

export function* classroom(W, { x = 0, z = 0, k = 1.8, empty = [[0, 3]], seed = 1, out = true, seen = [-1e6, 1e6], after = false, lake = 0, trees = true, mood = {} } = {}) {
  const s = k / 10, R = new THREE.Group(), r = rng(seed * 101 + 5), at = (X, Z) => ({ x: x + X * s, z: z + Z * s }); R.name = 'the classroom'; R.scale.setScalar(s); W.add(R, x, z);
  const bays = [-BAY, 0, BAY], u = (z) => -z * s, panes = bays.flatMap(b => [[-1, 0], [0, 1]].map(([a, e]) => { const p = [u(b + (e ? OPEN * 0.76 * e : 0.35)), u(b + (a ? OPEN * 0.76 * a : 0.35))]; if (a) p[0] = u(b - 0.35); return [Math.min(...p), Math.max(...p), SILL * s, HEAD * s]; }));
  const BOUNCE = mood.bounce ?? [0xffd2a0, 0.62], BEAM = mood.beams ?? [0xffe3b4, 0.032];
  const L = indoor({ at: [x, z], ry: PI, wall: X * s, pane: [u(BAY + OPEN), u(-BAY - OPEN), SILL * s, HEAD * s], post: [0.3275, 0.6725], postW: 1.4 * s, sky: mood.sky ?? 0xc4d8f6, haze: mood.haze ?? 0xf4ecdc, k: mood.k ?? 1.35, amb: mood.amb ?? 0.60,
    lamps: [-24, 4, 30].map(q => ({ at: [u(q), 1.5 * s, 17 * s], to: [u(q), 30 * s, 6 * s], colour: BOUNCE[0], k: BOUNCE[1], reach: 26 * s, cone: -0.2 })), beams: { panes, colour: BEAM[0], k: BEAM[1], far: 60 * s } });
  const put = (o, X = 0, Y = 0, Z = 0, ry = 0) => { o.position.set(X, Y, Z); o.rotation.y = ry; R.add(o); return o; }, still = (o) => { o.traverse(q => { q.castShadow = false; }); return o; };
  W.before(() => L.sun(LOOK.uLkSunD.value));
  for (const b of bays) W.window(at(X, b).x, at(X, b).z, -PI / 2, { width: OPEN * 2 * s, height: HEAD * s, sill: SILL * s, name: 'a school window', mid: [x + 0.6 * k, z + 1.6 * k], wide: 11.6 * k, paint: sunlit });
  // ---- floor, platform, walls, ceiling
  const f = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2).rotateX(-PI / 2), L.lit(groundMat(PARQUET(x, z, s), { colour: 0x8c7258, name: `school parquet ${x},${z},${s}` }), { gloss: mood.wax ?? 1 })); f.receiveShadow = true; f.name = 'the floor'; put(f);
  shell(L, put, still); yield; windows(L, put, still, bays); yield;
  const curtain = curtains(W, L, put, bays, mood.cloth); front(L, put, r); yield; corridor(L, put, still, r); yield;
  const back = new THREE.Group(); back.name = 'the back of the room'; R.add(back); rear(L, back, seed); yield;
  W.before((Q, cam) => { back.visible = cam.position.z > z - (Z - 1) * s || Math.abs(cam.position.x - x) > X * s; });
  // ---- thirty desks and chairs, set in rows by hand
  const N = 30, desks = new THREE.InstancedMesh(S.deskTop(), L.lit(S.topMat()), N), frames = new THREE.InstancedMesh(S.deskFrame(), L.kit, N), chairs = new THREE.InstancedMesh(S.chair(), L.kit, N), M = new THREE.Matrix4(), T = new THREE.Vector3(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), shades = [], where = (c, q) => [29.5 - 11.2 * c, 23.5 - 13.8 * q], D = new S.Things(seed + 3), G = new S.Things(seed + 4), B = new S.Things(seed + 6);
  for (let c = 0, i = 0; c < 6; c++) for (let q = 0; q < 5; q++, i++) { const [X0, Z0] = where(c, q), hers = EMPTY(empty, c, q), j = hers ? 0 : 1, a = (r() - 0.5) * 0.05 * j, dx = (r() - 0.5) * 0.5 * j, dz = (r() - 0.5) * 0.6 * j; M.compose(T.set(X0 + dx, 0, Z0 + dz), Q.setFromAxisAngle(up, a), one); desks.setMatrixAt(i, M); frames.setMatrixAt(i, M); desks.setColorAt(i, col.setScalar(0.92 + 0.16 * r())); frames.setColorAt(i, col.setScalar(0.94 + 0.12 * r()));
    const ca = (r() - 0.5) * 0.10 * j + (after && hers ? -0.30 : 0), cz = Z0 - S.DESK.back + (r() - 0.5) * 0.5 * j + (after ? hers ? -0.7 : 1.9 : 0); M.compose(T.set(X0 + dx * 0.6, 0, cz), Q.setFromAxisAngle(up, ca), one); chairs.setMatrixAt(i, M); chairs.setColorAt(i, col.setScalar(0.92 + 0.16 * r()));
    for (const [w, d, h, y, ox, oz] of [[6, 4.2, 1.5, 5.6, X0, Z0], [3.7, 3.7, 0.25, 4.1, X0, cz], [3.7, 0.5, 1.9, 6.1, X0, cz - 1.95]]) shades.push({ u: u(oz), s: ox * s, a: 0, w: d * s, d: w * s, h: h * s, y: y * s });
    if (!after || r() < 0.35) D.at(X0 + dx, 0, Z0 + dz, { ry: a }, () => tray(D, r)); if (!hers && !after) for (const [d, i] of [[D, 0], [B, 1]]) d.at(X0 + dx, S.DESK.h, Z0 + dz, { ry: a + PI }, () => lesson(d, rng(seed * 911 + c * 5 + q), c * 5 + q, i));
    // bags hang away from the aisle the line takes, between the first column and the second
    if (hers || !after && r() < 0.72) { const e = c === 0 ? 1 : -1; G.at(X0 + dx + e * 3.72, 6.05, Z0 + dz + 0.3, { ry: e > 0 ? 0 : PI }, () => S.bag(G, [0x3a5866, 0x2f4450, 0x476573, 0x3a5866, 0x54404a][Math.floor(r() * 5)], { charm: hers ? 0xc8473a : r() < 0.4 ? [0xe0b04a, 0x7fae9a, 0xd98a9a][Math.floor(r() * 3)] : 0 })); shades.push({ u: u(Z0 + 0.3), s: (X0 + e * 3.72) * s, a: 0, w: 3.7 * s, d: 1.2 * s, h: 2.6 * s, y: 2.2 * s }); } }
  for (const [o, n] of [[desks, 'desk tops'], [frames, 'desk frames'], [chairs, 'chairs']]) { o.name = n; o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); put(o); } put(D.mesh(L, 'on the desks', { shadow: false })); put(B.mesh(L, 'pencil cases')); put(G.mesh(L, 'school bags')); yield;
  // ---- how much of the windows each spot of the floor sees past all that; the light in the air, the dust in it
  shades.push({ u: u(38.6), s: 0, a: 0, w: 5.6 * s, d: 11.5 * s, h: 9.5 * s, y: 1.8 * s }); yield* L.settle({ u0: u(Z), u1: u(-Z), s0: -X * s, s1: X * s, cell: 1.25 * s, rays: [14, 3] }, shades);
  const g = L.glass(paneGeo(bays)); put(g, X + 0.6, 0, 0, PI / 2); L.dust(W, { box: [u(Z), u(-Z), 0.2 * s, 29 * s, -10 * s, X * s], n: 560, size: 0.009 * k, op: 0.6, seed }); yield;
  if (out) yield* outside(W, { x, z, s, seen, lake, trees });
  const seat = (c, q) => { const [a, b] = where(c, q), p = at(a, b - S.DESK.back); return { x: p.x, y: S.DESK.seat * s, z: p.z }; }, desk = (c, q) => { const [a, b] = where(c, q), p = at(a, b); return { x: p.x, y: S.DESK.h * s, z: p.z, ry: 0 }; };
  return { group: R, L, seat, desk, board: R.getObjectByName('the blackboard'), curtain, back, at, s };
}
// ---------------------------------------------------------------- what lies ready for the lesson; as whoever sits there sees it (x to the right, -z away)
// (what is flat throws no shadow one could see, a pencil case does: what = 0 the one, 1 the other)
function lesson(d, r, n, what) {
  const t = r(), w = (a) => (r() - 0.5) * a, cc = [0x4c5c70, 0x7c4a50, 0x4a6b5e, 0xbf9a50, 0x5d666e, 0xcf8e98, 0x353b44][Math.floor(r() * 7)], ink = [0x2f5f86, 0xc64e3e, 0x2e333c, 0xd9a83a][n % 4], V = [w(1), w(1), w(1), w(1), w(1), r()], cloth = (x, z, ry) => { if (what) d.at(x, 0, z, { ry }, () => S.pencilCase(d, cc)); }, flat = (x, z, ry, fn) => { if (!what) d.at(x, 0, z, { ry }, fn); }, pen = (x, z, ry) => { if (what) S.pen(d, x, z, ry, ink); };
  if (t < 0.45) { flat(-0.95 + V[0] * 0.2, 0.25 + V[1] * 0.2, V[2] * 0.12, () => S.openBook(d, n % 2, { c: 0x7c4a3a, share: 0.35 + 0.3 * V[5] })); flat(1.98 + V[3] * 0.1, 0.4 + V[4] * 0.3, V[1] * 0.2, () => S.shutBook(d, 6 + n % 2)); pen(1.9, 0.5, 0.9 + V[2] * 0.6); cloth(1.35 + V[0] * 0.4, -1.55, V[3] * 0.3); }
  else if (t < 0.80) { flat(0.95 + V[0] * 0.2, 0.35 + V[1] * 0.2, V[2] * 0.12, () => S.openNote(d)); flat(-1.75 + V[3] * 0.2, -0.15 + V[4] * 0.2, 0.12 + V[1] * 0.2, () => S.shutBook(d, 1)); pen(1.0, 0.7, 0.8 + V[2] * 0.5); cloth(-1.2 + V[0] * 0.5, -1.66, V[3] * 0.2); }
  else { flat(V[0] * 0.3, 0.2 + V[1] * 0.2, V[2] * 0.16, () => S.openBook(d, (n + 1) % 2, { c: 0x7c4a3a })); cloth(1.5, -1.6, V[3] * 0.3); pen(-1.6, -1.55, V[4] * 0.4); }
}
const tray = (d, r) => { const n = 1 + Math.floor(r() * 4); let y = 5.68; for (let i = 0; i < n; i++) { const t = 0.10 + r() * 0.16; d.add(box(1.8, t, 2.5, 0.01), [0xe8e2d2, 0x7c4a3a, 0x4a7484, 0xc99a48, 0x64855f, 0xb3625a, 0x617f98][Math.floor(r() * 7)], PAPER, (n > 2 ? -1.2 : 1.1) + (r() - 0.5) * 0.4, y + t / 2, -0.35 + (r() - 0.5) * 0.3, { ry: (r() - 0.5) * 0.2 }); y += t + 0.006; } };

// ---------------------------------------------------------------- walls, platform, ceiling
const CREAM = 0xe6e1d8, DADO = 0x8b97a6, OAK = 0x9a6d42, DARK = 0x5a3f2a;
function shell(L, put, still) {
  const w = new Kit(41), wall = (x0, x1, y0, y1, c, f) => { const a = x1 - x0, b = y1 - y0; w.add(new THREE.PlaneGeometry(a, b, Math.max(1, Math.round(a / 8)), Math.max(1, Math.round(b / 8))), c, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, 0, { v: 0, tint: (x, y) => { const Y = y + (y0 + y1) / 2; return (0.84 + 0.16 * Math.min(1, Y / 7)) * (0.86 + 0.14 * Math.min(1, (H - Y) / 6)); } }); };
  // (a wall is drawn as if one stood before it: x to the right)
  w.at(0, 0, Z, { ry: PI }, () => { wall(-X, X, 9, H, CREAM); wall(-X, X, 0, 9, DADO); });
  w.at(-X, 0, 0, { ry: PI / 2 }, () => { wall(-Z, -42, 0, H, CREAM); wall(42, Z, 0, H, CREAM); wall(-42, 42, 26.4, H, CREAM); wall(-23.6, 23.6, 9, 18.6, CREAM); wall(-23.6, 23.6, 0, 9, DADO); });
  w.at(X, 0, 0, { ry: -PI / 2 }, () => { wall(-Z, Z, HEAD, H, CREAM); wall(-Z, Z, 0, SILL, DADO); });
  put(still(L.mesh(w.geo(0)))).name = 'the walls';
  const p = new Kit(42); for (const [a, b, l] of [[0, Z - 0.12, 0], [-X + 0.12, 0, 1]]) { p.add(box(l ? 0.24 : X * 2, 1.0, l ? Z * 2 : 0.24, 0.03), DARK, WOOD, a, 0.5, b); if (!l) p.add(box(X * 2, 0.5, 0.3, 0.05), OAK, WOOD, 0, 9.1, Z - 0.12); } p.add(box(0.24, 1.0, Z * 2, 0.03), DARK, WOOD, X - 0.12, 0.5, 0);
  // the platform before the board: worn boards, a rounded edge
  for (let i = 0; i < 9; i++) p.add(box(50, 0.3, 1.18, 0.03), [0x9d7048, 0x936742, 0xa67850][i % 3], WOOD, 0, 1.65, 35.6 + i * 1.2, { g: 0, tint: (x) => 1.0 + 0.10 * Math.exp(-x * x / 160) }); p.add(box(50.4, 1.6, 0.3, 0.03), 0x7a5232, WOOD, 0, 0.8, 35.1); for (const e of [-1, 1]) p.add(box(0.3, 1.6, 11, 0.03), 0x7a5232, WOOD, e * 25.1, 0.8, 40.4, { g: 2 }); p.add(box(50.8, 0.36, 0.5, 0.12), 0xa87a4e, WOOD, 0, 1.66, 34.95);
  const o = L.mesh(p.geo(0)); put(o).name = 'the platform';
  // the ceiling: white boards, six long lamps nobody has switched on
  const c = new Kit(43); c.add(new THREE.PlaneGeometry(X * 2, Z * 2, 12, 14).rotateX(PI / 2), 0xe9e5dc, FLAT, 0, H, 0, { v: 0, tint: (x) => 0.90 + 0.10 * (x / X * 0.5 + 0.5) }); for (let i = 1; i < 8; i++) c.add(box(0.08, 0.03, Z * 2, 0.004), 0xbdb8b0, FLAT, -X + i * 9.25, H - 0.01, 0); for (let i = 1; i < 10; i++) c.add(box(X * 2, 0.03, 0.08, 0.004), 0xbdb8b0, FLAT, 0, H - 0.01, -Z + i * 9.2);
  for (const x of [-14, 14]) for (const z of [-28, 0, 28]) c.at(x, H, z, {}, () => { c.add(once('school lamp', () => { const q = new THREE.Shape([[-1.6, 0], [1.6, 0], [0.55, -0.75], [-0.55, -0.75]].map(a => new THREE.Vector2(...a))); return new THREE.ExtrudeGeometry(q, { depth: 12.4, bevelEnabled: false }).translate(0, 0, -6.2); }), 0xf0efea, GLAZE); for (const e of [-1, 1]) { c.add(once('school tube', () => new THREE.CylinderGeometry(0.17, 0.17, 11.8, 10).rotateX(PI / 2)), 0xf8f8f4, GLAZE, e * 1.12, -0.78, 0); for (const q of [-1, 1]) c.add(box(0.36, 0.7, 0.3, 0.05), 0xd9d8d2, GLAZE, e * 1.12, -0.55, q * 6.05); } });
  put(still(L.mesh(c.geo(0)))).name = 'the ceiling';
}
// ---------------------------------------------------------------- three windows, each two sashes that slide and two small ones over them; the sill
function windows(L, put, still, bays) {
  const g = new Kit(44), A = 0xc6cdd2, B = 0xb2bbc2, E = 20.4;
  for (const b of bays) { for (const e of [-1, 1]) g.add(box(2.2, HEAD - SILL, 0.5, 0.05), A, METAL, X + 0.9, (HEAD + SILL) / 2, b + e * (OPEN - 0.2), { g: 1 }); for (const [y, t] of [[SILL + 0.25, 0.5], [HEAD - 0.2, 0.4], [E, 0.7]]) g.add(box(2.2, t, OPEN * 2, 0.05), A, METAL, X + 0.9, y, b, { g: 2 });
    for (const e of [-1, 1]) for (const [y0, y1, t] of [[SILL + 0.5, E - 0.3, 0.62], [E + 0.35, HEAD - 0.35, 0.46]]) { const w = OPEN - 0.1, zc = b + e * (w / 2 - 0.15), x = X + (e > 0 ? 0.45 : 1.05); for (const q of [-1, 1]) g.add(box(0.5, y1 - y0, t, 0.07), B, METAL, x, (y0 + y1) / 2, zc + q * (w - t) / 2, { g: 1 }); for (const y of [y0 + t / 2, y1 - t / 2]) g.add(box(0.5, t, w, 0.07), B, METAL, x, y, zc, { g: 2 }); }
    g.add(rboxLite(0.3, 0.7, 0.4, 0.08), 0x7f8a92, METAL, X + 0.1, 14.6, b - 0.05); g.add(box(0.12, 1.2, 0.22, 0.03), 0x9aa4ab, METAL, X + 0.12, 14.0, b + OPEN - 1.0); g.add(box(0.12, 1.2, 0.22, 0.03), 0x9aa4ab, METAL, X + 0.72, 14.0, b - OPEN + 1.0); }
  // the posts between, a hand's breadth into the room, and the wall round the openings
  for (const z of [-BAY - OPEN - 0.9, -BAY / 2, BAY / 2, BAY + OPEN + 0.9]) { const w = Math.abs(z) > 40 ? 1.7 : BAY - 2 * OPEN, up = H - SILL; g.add(box(3.4, SILL, w, 0.012), DADO, FLAT, X + 0.7, SILL / 2, z, { g: 1, v: 0, tint: (x, y) => 0.86 + 0.14 * Math.min(1, (y + SILL / 2) / 7) }); g.add(box(3.4, up, w, 0.02), CREAM, FLAT, X + 0.7, SILL + up / 2, z, { g: 1, v: 0, tint: (x, y) => 0.90 + 0.10 * Math.min(1, (y + up / 2) / 6) }); g.add(box(3.7, 1.0, w + 0.4, 0.05), DARK, WOOD, X + 0.7, 0.5, z, { g: 2 }); }
  g.add(box(2.4, 0.3, Z * 2, 0.08), DARK, WOOD, X - 0.5, SILL + 0.02, 0, { g: 2 }); g.add(box(0.14, 0.34, Z * 2, 0.04), 0x8a6340, WOOD, X - 1.72, SILL + 0.02, 0, { g: 2 }); g.add(box(0.5, 0.6, Z * 2, 0.05), 0x7c8796, FLAT, X - 0.2, SILL - 0.45, 0, { g: 2, v: 0 });
  g.add(box(0.12, 1.2, 0.8, 0.02), 0xe9e6de, GLAZE, X - 0.05, 3.2, -8);
  put(still(L.mesh(g.geo(0)))).name = 'the windows';
}
const paneGeo = (bays) => { const P = [], I = []; for (const b of bays) { const n = P.length / 3; for (const [a, y] of [[-1, SILL], [1, SILL], [1, HEAD], [-1, HEAD]]) P.push(-b + a * OPEN, y, 0); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
// what one window lets through, drawn: the stile where the sashes meet, the bar under the small ones, a gathered curtain on either side
function sunlit(g, w, h) {
  const X = (v) => (v / (2 * OPEN) + 0.5) * w, Y = (y) => (HEAD - y) / (HEAD - SILL) * h; g.filter = 'blur(0.8px)'; g.fillStyle = '#fff'; for (const e of [-1, 1]) for (const [y0, y1] of [[SILL + 1.05, 19.5], [21.2, HEAD - 0.75]]) { const a = X(e < 0 ? -OPEN + 0.7 : 0.42), b = X(e < 0 ? -0.42 : OPEN - 0.7); g.fillRect(a, Y(y1), b - a, Y(y0) - Y(y1)); }
  // (the curtains drawn aside let a little of it through, more between their folds)
  g.filter = 'blur(2px)'; for (const e of [-1, 1]) for (let i = 0; i < 18; i++) { const u = OPEN - i * 0.16; g.fillStyle = `rgba(0,0,0,${0.80 + 0.13 * Math.sin(i * 1.9)})`; g.fillRect(X(e > 0 ? u - 0.18 : -u), 0, 0.19 / (2 * OPEN) * w, h); }
}
// ---------------------------------------------------------------- curtains: thin pale cloth pushed aside beside every window; it hangs free, and the air that comes in moves it. The last one is drawn half across
function curtains(W, L, put, bays, shine = [0xffeacb, 0.32]) {
  const m = L.lit(once('school curtain' + L.U.inF.value.x + ',' + L.U.inF.value.y, () => { const m = new THREE.MeshStandardMaterial({ color: 0xefe8de, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: shine[0], emissiveIntensity: shine[1] }); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'school curtain';
    m.onBeforeCompile = (q) => { Object.assign(q.uniforms, m.userData.u); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFree; uniform float cT, cB;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float b = cB * aFree.x, p = aFree.y, g = 0.5 + 0.32 * sin(cT * 0.41 + p) + 0.18 * sin(cT * 0.73 + p * 2.3); transformed.z += b * (2.9 * g + 0.55 * sin(cT * 1.25 - position.y * 0.20 + position.x * 0.30 + p) + 0.18 * sin(cT * 2.6 + position.x * 0.9)); transformed.x += b * (0.9 * sin(cT * 0.66 + p - position.y * 0.10)); transformed.y += b * b * 0.30 * g; }`); q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor * vColor;'); }; m.userData.u = { cT: { value: 0 }, cB: held({ value: 1 }) }; return m; }));
  // w wide, h long, n folds; free: how much of the wind it takes at its hem
  const cloth = (w, h, n, free, seed) => { const q = rng(seed), P = [q() * 6, q() * 6, q() * 6], U = Math.round(n * 7), V = 14, g = new THREE.PlaneGeometry(w, h, U, V), p = g.attributes.position, c = [], f = []; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w + 0.5, t = 0.5 - p.getY(i) / h, fold = Math.sin(a * n * 6.283 + P[0] + 0.9 * Math.sin(a * 5 + P[1]) + 0.5 * Math.sin(t * 2.4 + a * 9 + P[2])), deep = 0.20 + 0.26 * Math.min(1, t * 4);
      p.setXYZ(i, (a - 0.5) * w * (1 + 0.10 * t * t + 0.04 * Math.sin(t * 5 + P[1])), p.getY(i) + (t > 0.99 ? 0.12 * Math.sin(a * 7 + P[2]) : 0), deep * (fold + 0.25 * Math.sin(a * n * 14 + P[2]))); const l = (0.66 + 0.34 * (0.5 + 0.5 * fold)) * (t > 0.965 ? 0.86 : 1); c.push(l, l, l); f.push(free * t ** 1.5, seed * 1.7); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aFree', new THREE.Float32BufferAttribute(f, 2)); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(w, h) / 2 + 6); return g; };
  const all = new THREE.Group(), Y = 27.2, long = 20.4, x = X - 2.75; all.name = 'the curtains'; bays.forEach((b, i) => { for (const e of [-1, 1]) { const loose = i === 0 && e < 0, w = loose ? 8.6 : 3.3 + 0.4 * Math.sin(i * 2 + e), o = new THREE.Mesh(cloth(w, long, loose ? 8 : 5, loose ? 1 : 0.42, i * 2 + (e > 0) + 3), m); o.position.set(x, Y - long / 2, b + e * (OPEN + 0.6 - w / 2)); o.rotation.y = -PI / 2; o.receiveShadow = true; o.castShadow = false; o.name = 'a curtain'; all.add(o); } }); put(all);
  const k = new Kit(45); for (const b of bays) { k.add(new THREE.CylinderGeometry(0.15, 0.15, OPEN * 2 + 1.8, 8).rotateX(PI / 2), 0xb9c0c4, METAL, x, Y + 0.14, b); for (const e of [-1, 0, 1]) k.add(box(2.9, 0.28, 0.24, 0.05), 0xb9c0c4, METAL, X - 1.4, Y + 0.18, b + e * (OPEN + 0.3)); } const o = L.mesh(k.geo(0), false); o.name = 'curtain rails'; put(o);
  W.each((b, dt, t) => { m.userData.u.cT.value = t; }); all.userData.blow = m.userData.u.cB; return all;
}
// ---------------------------------------------------------------- the front: the board and all that belongs to it
function front(L, put, r) {
  const b = new THREE.Mesh(new THREE.PlaneGeometry(36, 12), L.lit(new THREE.MeshStandardMaterial({ map: S.board(), roughness: 0.86 }))); b.name = 'the blackboard'; b.receiveShadow = true; put(b, 0, 16.6, Z - 0.35, PI);
  const F = Z - 0.02; let d = new S.Things(51); d.at(0, 16.6, F, { ry: PI }, () => { for (const e of [-1, 1]) { d.add(box(0.5, 13, 0.5, 0.08), 0x8a5f3a, WOOD, e * 18.25, 0, 0.25, { g: 1 }); d.add(box(37, 0.5, 0.5, 0.08), 0x8a5f3a, WOOD, 0, e * 6.25, 0.25, { g: 0 }); } d.add(box(36.6, 0.16, 1.1, 0.04), 0x8a5f3a, WOOD, 0, -6.55, 0.6, { g: 0 }); d.add(box(36.6, 0.42, 0.12, 0.03), 0x8a5f3a, WOOD, 0, -6.36, 1.12, { g: 0 }); d.at(0, -6.46, 0, {}, () => S.chalk(d, -17.6, 17.6, 0.62));
    for (const [x, y, c] of [[13.0, 4.9, 0xd9534a], [13.8, 4.9, 0x4a8ac0], [12.6, 2.1, 0xe0b04a]]) d.add(once('magnet', () => new THREE.CylinderGeometry(0.17, 0.19, 0.14, 14).rotateX(PI / 2)), c, GLAZE, x, y, 0.42);
    // over it: the box the bell comes out of, the clock, what the school wants them to be
    d.at(0, 9.7, 0, {}, () => S.bellBox(d)); d.at(-7.6, 9.6, 0.05, {}, () => S.wallClock(d)); d.at(9.8, 9.5, 0, {}, () => S.framed(d, 9.2, 2.9, S.MOTTO));
    // toward the windows: the timetable and a shelf of dictionaries under it; toward the door the plan of the month
    d.at(-26.8, 1.6, 0, {}, () => { board(d, 11.5, 9.4); d.pin(-2.3, 1.7, 0.24, 6.2, 4.46, S.TABLE); d.pin(3.4, 0.9, 0.25, 3.7, 5.3, S.NOTICE(1), { rz: -0.02 }); d.pin(-3.4, -2.7, 0.24, 2.4, 3.36, S.DUTY, { rz: 0.02 }); d.pin(0.1, -2.6, 0.24, 2.5, 3.5, S.NOTICE(0), { rz: -0.03 }); }); d.at(26.0, 1.4, 0, {}, () => { board(d, 10.5, 9.0); d.pin(-1.2, 1.6, 0.24, 6.6, 4.74, S.MONTH, { rz: 0.01 }); d.pin(3.2, -1.2, 0.25, 2.8, 4.0, S.NOTICE(3)); d.pin(-2.6, -2.5, 0.24, 2.3, 3.3, S.NOTICE(2), { rz: 0.03 }); }); });
  put(d.mesh(L, 'the front wall', { shadow: false })); d = new S.Things(52);
  // the low shelf in the corner by the window
  d.at(27.0, 0, F, { ry: PI }, () => { const w = 13.6, C = 0xb98a54; for (const e of [-1, 1]) d.add(box(0.3, 8.2, 3.6, 0.03), C, WOOD, e * (w / 2 - 0.15), 4.1, 1.8, { g: 1 }); for (const y of [0.5, 4.2, 8.2]) d.add(rbox(w, 0.3, 3.7, 0.05), C, WOOD, 0, y, 1.85, { g: 0 }); d.add(box(w, 7.8, 0.1, 0.01), 0x94683e, WOOD, 0, 4.2, 0.08, { g: 0 }); S.readers(d, -w / 2 + 0.4, w / 2 - 2.2, { y: 0.66, z: 3.2, from: 0, h: 2.6 }); S.readers(d, -w / 2 + 0.4, w / 2 - 3.4, { y: 4.36, z: 3.2, from: 5, h: 2.7 });
    for (let i = 0; i < 9; i++) d.at(3.9 + (r() - 0.5) * 0.2, 8.36 + i * 0.13, 1.9 + (r() - 0.5) * 0.2, { ry: (r() - 0.5) * 0.16 }, () => S.shutBook(d, 6 + i % 2, { t: 0.12 })); d.at(-4.4, 8.36, 1.9, {}, () => S.cosmos(d, 11)); d.at(-0.6, 8.36, 1.7, { ry: 0.2 }, () => { d.add(box(2.6, 1.0, 1.9, 0.04), 0xd8c39a, PAPER, 0, 0.5, 0); for (let i = 0; i < 12; i++) d.add(box(0.03, 1.5, 1.4, 0.003), i % 4 ? 0xf4f1e8 : 0xe9c9c4, PAPER, -1.1 + i * 0.19, 1.0, 0, { rz: (r() - 0.5) * 0.12 }); }); });
  // the lectern, on it the register and a book; the big triangle on its hook
  d.at(0, 1.8, 38.6, { ry: PI }, () => { const y = S.lectern(d); d.at(-1.2, y, -0.1, { ry: PI - 0.06 }, () => S.openBook(d, 0, { c: 0x7c4a3a })); d.at(3.0, y, 0.1, { ry: PI + 0.2 }, () => { d.add(box(2.2, 0.16, 3.1, 0.02), 0x23272e, CLOTH, 0, 0.08, 0); d.add(box(1.5, 0.01, 0.6, 0.002), 0xe9e4d6, PAPER, 0, 0.165, 0.5); }); d.at(-4.2, y, 0.6, { ry: 0.2 }, () => { d.add(box(1.7, 0.5, 0.9, 0.03), 0xc9a06a, PAPER, 0, 0.25, 0); for (let i = 0; i < 6; i++) d.add(once('chalk up', () => new THREE.CylinderGeometry(0.055, 0.055, 0.8, 7)), [0xf6f6f0, 0xee9f96, 0xf2dc84][i % 3], FLAT, -0.6 + i * 0.24, 0.55, 0, { rz: 0.1 * (i - 3) }); }); });
  put(d.mesh(L, 'the front of the room'));
}
// a green felt board in a frame of wood
function board(d, w, h) { d.add(box(w, h, 0.12, 0.01), 0x4f7f62, CLOTH, 0, 0, 0.12); for (const e of [-1, 1]) { d.add(box(0.36, h + 0.72, 0.3, 0.04), 0xa87a4a, WOOD, e * (w / 2 + 0.18), 0, 0.15, { g: 1 }); d.add(box(w + 0.72, 0.36, 0.3, 0.04), 0xa87a4a, WOOD, 0, e * (h / 2 + 0.18), 0.15, { g: 0 }); } }
// ---------------------------------------------------------------- toward the corridor: two pairs of sliding doors, high windows with frosted glass between them
function corridor(L, put, still, r) {
  const d = new S.Things(61), g = new Kit(62), F = 0x9c7248, F2 = 0xb0845a, ice = (w, h, x, y, z = 0.1) => g.add(new THREE.PlaneGeometry(w, h), 0xffffff, FLAT, x, y, z, { v: 0, tint: (a, b) => 0.82 + 0.18 * (b / h + 0.5) });
  d.at(-X, 0, 0, { ry: PI / 2 }, () => { for (const c of [-32.8, 32.8]) { for (const e of [-1, 1]) d.add(box(0.8, 26.6, 1.2, 0.05), F, WOOD, c + e * 9.4, 13.3, 0.2, { g: 1 }); d.add(box(19.6, 0.8, 1.2, 0.05), F, WOOD, c, 20.6, 0.2, { g: 0 }); d.add(box(19.6, 0.8, 1.2, 0.05), F, WOOD, c, 26.4, 0.2, { g: 0 }); d.add(box(18.4, 0.2, 1.0, 0.03), 0x8f979c, METAL, c, 0.1, 0.2);
      for (const e of [-1, 1]) { const x = c + e * 4.5, z = e > 0 ? 0.1 : 0.5; for (const q of [-1, 1]) d.add(box(0.9, 20, 0.35, 0.05), F2, WOOD, x + q * 4.2, 10.2, z, { g: 1 }); for (const y of [0.8, 9.6, 19.8]) d.add(box(9.2, y < 1 ? 1.4 : 0.9, 0.35, 0.05), F2, WOOD, x, y, z, { g: 0 }); d.add(box(7.6, 7.6, 0.16, 0.02), 0xc39a68, WOOD, x, 5.4, z, { g: 1 }); d.add(box(0.12, 1.6, 0.12, 0.03), 0x4a3a2c, METAL, x - e * 3.9, 11.6, z + 0.2); } d.add(box(0.3, 5.0, 0.4, 0.04), F2, WOOD, c, 23.5, 0.1, { g: 1 }); }
    for (const y of [18.6, 26.4]) d.add(box(46.4, 0.7, 0.8, 0.05), F, WOOD, 0, y, 0.2, { g: 0 }); for (let i = 0; i <= 6; i++) d.add(box(i % 2 ? 0.4 : 0.8, 7.4, 0.6, 0.05), F, WOOD, -22.8 + i * 7.6, 22.5, 0.15, { g: 1 }); d.add(box(47, 0.5, 0.3, 0.05), OAK, WOOD, 0, 9.1, 0.12, { g: 0 });
    // hooks and what hangs there, papers, the switches by the door
    d.add(box(26, 0.8, 0.3, 0.04), F2, WOOD, -6, 15.4, 0.15, { g: 0 }); for (let i = 0; i < 10; i++) d.add(S.pipe([[-17.7 + i * 2.6, 15.4, 0.3], [-17.7 + i * 2.6, 15.3, 0.9, 0.2], [-17.7 + i * 2.6, 15.8, 1.0]], 0.07, 5, 2), 0xb9c0c4, METAL); for (const [i, c] of [[1, 0x9c5a50], [4, 0x52697f], [5, 0xbfa05a], [8, 0x668468]]) d.at(-17.7 + i * 2.6, 15.3, 0.75, {}, () => { d.add(once('gym bag', () => lathe([[0, -3.72], [0.62, -3.70], [0.98, -3.45], [1.10, -2.9], [1.06, -2.2], [0.86, -1.6], [0.44, -1.16], [0.36, -1.02], [0.52, -0.80], [0.60, -0.72], [0.50, -0.72], [0.30, -0.95]], 18).clone().scale(1, 1, 0.56)), c, CLOTH, 0, 0, 0.18, { ry: i }); for (const e of [-1, 1]) d.add(S.pipe([[e * 0.36, -1.04, 0.12], [e * 0.06, 0, 0]], 0.04, 4), 0xe6e0d0, CLOTH); });
    d.pin(12.6, 13.9, 0.08, 2.9, 4.1, S.NOTICE(3), { rz: 0.02 }); d.pin(16.2, 13.8, 0.08, 2.9, 4.1, S.NOTICE(1), { rz: -0.02 }); d.pin(19.8, 13.9, 0.08, 2.9, 4.1, S.NOTICE(2)); d.add(box(1.3, 1.9, 0.14, 0.04), 0xeeebe2, GLAZE, -21.8, 13.2, 0.08); for (const q of [-0.45, 0.45]) d.add(box(0.5, 0.9, 0.12, 0.03), 0xd9d5ca, GLAZE, -21.8, 13.2 + q * 1.1, 0.16);
  });
  g.at(-X, 0, 0, { ry: PI / 2 }, () => { for (const c of [-32.8, 32.8]) { for (const e of [-1, 1]) ice(7.8, 9.4, c + e * 4.5, 14.7, e > 0 ? 0.1 : 0.5); ice(18, 5.2, c, 23.5, 0.05); } ice(45.6, 7.2, 0, 22.5, 0.05); });
  const m = L.lit(once('frosted glass, school' + L.U.inF.value.x, () => { const m = new THREE.MeshStandardMaterial({ color: 0x9fb2c6, vertexColors: true, roughness: 0.35, emissive: 0xb4c6dc, emissiveIntensity: 0.26 }); m.customProgramCacheKey = () => 'frosted glass'; return m; })), o = new THREE.Mesh(g.geo(0), m); o.name = 'frosted panes'; o.receiveShadow = true; put(o); put(still(d.mesh(L, 'the wall to the corridor')));
}
// ---------------------------------------------------------------- behind the last row: the shelves, the green board, what they brushed in the first week
function rear(L, to, seed) {
  const d = new S.Things(seed + 70), w = new Kit(71); w.at(0, 0, -Z, {}, () => { w.add(new THREE.PlaneGeometry(X * 2, H, 9, 6), CREAM, FLAT, 0, H / 2, 0, { v: 0, tint: (x, y) => 0.86 + 0.14 * Math.min(1, (y + H / 2) / 9) }); }); const a = L.mesh(w.geo(0), false); a.name = 'the back wall'; a.material = one(L); to.add(a);
  d.at(-26.4, 0, -Z + 0.05, {}, () => { S.cubbies(d, 13, 3); }); d.at(-32.4, 0, -Z + 0.05, {}, () => S.broomLocker(d)); d.at(-6, 16.6, -Z, {}, () => { board(d, 40, 9.6); const P = [[S.MAPPED, 6.4], [S.NOTICE(0), 3.0], [S.NOTICE(1), 3.0], [S.TABLE, 5.4], [S.NOTICE(2), 3.0], [S.DUTY, 2.8], [S.NOTICE(3), 3.0], [S.MONTH, 5.2]]; let x = -19.2; P.forEach(([q, l], i) => { const h = l * q[3] / q[2]; d.pin(x + l / 2, (i % 3 - 1) * 0.7 + 0.6, 0.22 + 0.01 * i, l, h, q, { rz: (d.r() - 0.5) * 0.05 }); for (const e of [-1, 1]) d.add(once('pin head', () => new THREE.SphereGeometry(0.13, 7, 5)), [0xd9534a, 0x4a8ac0, 0xe0b04a][i % 3], GLAZE, x + l / 2 + e * l * 0.44, (i % 3 - 1) * 0.7 + 0.6 + h * 0.46, 0.3); x += l + 0.35 + d.r() * 0.35; }); });
  for (let i = 0; i < 12; i++) d.pin(-23 + i * 3.7, 25.0, -Z + 0.1, 2.5, 3.5, S.BRUSHED(i * 5 % 6), { rz: (d.r() - 0.5) * 0.02 }); d.at(20, 9.94, -Z + 2, {}, () => { S.readers(d, 0, 5.4, { y: 0, z: 1.0, from: 8, h: 2.6 }); }); d.at(2, 9.94, -Z + 2, { ry: 0.3 }, () => { d.add(new THREE.SphereGeometry(1.4, 24, 16), 0x6f9fb8, GLAZE, 0, 2.3, 0); d.add(new THREE.TorusGeometry(1.55, 0.07, 6, 30, PI).rotateZ(-1.2), 0xb9a06a, METAL, 0, 2.3, 0); d.add(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), 0xb9a06a, METAL, 0, 0.5, 0); d.add(new THREE.CylinderGeometry(0.9, 1.0, 0.16, 20), 0x6e4e30, WOOD, 0, 0.08, 0); });
  to.add(d.mesh(L, 'shelves and papers', { shadow: false }));
}
const one = (L) => { const m = twin(L.kit); m.side = THREE.FrontSide; return m; };      // (seen from inside only)
// ---------------------------------------------------------------- out there: the round lake and the hills behind it, from the first floor of the school; trees of the yard, two floodlights over the sports ground
const out = (m) => { const c = twin(m); c.defines = { ...c.defines, LOOK_OUT: '' }; return c; };
function* outside(W, { x, z, s, seen, lake, trees }) {
  const xw = x + X * s, F = yield* spot(xw, z, { s: -34, r: 40, up: 1.5, way: lake, bear: PI / 2 + 0.25, off: (a, b) => Math.hypot(a - xw, b - z) - 66 }), V = yield* vale(W, F, { clear: 230, span: seen }), P = new THREE.Vector3();
  // (nobody in here sees what lies behind the walls: it is taken away)
  const inView = (p, more = 0) => p.x - xw > -more && Math.abs(p.z - z) < 12 + more + 2.5 * Math.max(0, p.x - xw); V.group.updateMatrixWorld(true);
  for (const o of [...V.group.children].flatMap(q => q.isMesh ? [q] : [...q.children])) { for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) m.defines = { ...m.defines, LOOK_OUT: '' }; const g = o.geometry; if (!o.isMesh || !g) continue; if (!g.boundingSphere) g.computeBoundingSphere(); const S = (o.boundingSphere ?? g.boundingSphere).clone().applyMatrix4(o.matrixWorld); if (!inView(S.center, S.radius)) { o.removeFromParent(); continue; } if (o.isInstancedMesh || !g.index || g.isInstancedBufferGeometry) continue;
    const a = g.attributes.position, I = g.index.array, K = []; for (let i = 0; i < I.length; i += 3) { let some = false; for (let j = 0; j < 3 && !some; j++) some = inView(P.fromBufferAttribute(a, I[i + j]).applyMatrix4(o.matrixWorld), 14); if (some) K.push(I[i], I[i + 1], I[i + 2]); } if (K.length < I.length) g.setIndex(K); }
  yield;
  // crowns of the trees that stand along the yard: they reach up to the first floor
  const T = [2, 5].map(n => { const t = leafy({ seed: n, height: 12, wide: 1.1, far: n > 2, colours: [0x5f9440, 0x4a7f3c, 0x78ab4c, 0x96bd58] }); t.traverse(o => { if (o.isMesh) o.material = out(o.material); }); return t; }), Q = [[[17, 9.6, 0.4, 0.96], [25, -36, 1.9, 1.5]], [[24, 17.5, 1.1, 1.0], [27, 4.6, 3.0, 0.86], [34, -49, 0.3, 1.6], [19, -27, 2.2, 1.12]]];
  if (trees) T.forEach((t, i) => { for (const o of W.many(t, Q[i].map(([a, b, ry, q]) => [xw + a, -10.4, z + b, ry, q]), { shadow: false })) o.name = 'trees of the yard'; }); yield;
  // two white floodlights on an arm that is braced against the wall
  const k = new Kit(81), A = 0xaab3b8, B = 0xeef0ee; k.add(box(22, 0.5, 0.5, 0.05), A, METAL, 11, 0, 0); k.add(box(14.2, 0.4, 0.4, 0.05), A, METAL, 6.7, -3.0, 0, { rz: 0.44 }); k.add(box(0.3, 8, 1.8, 0.05), A, METAL, 0.15, -3.0, 0); k.add(box(0.6, 0.45, 7.4, 0.05), A, METAL, 20.6, 0.35, 0);
  for (const e of [-1, 1]) k.at(20.6, 2.3, e * 2.2, { ry: 0.25 * e, rz: -0.42 }, () => { k.add(once('floodlight', () => lathe([[0, -1.6], [0.70, -1.52], [0.98, -1.15], [1.04, -0.2], [1.42, 0.7], [1.56, 1.45], [1.66, 1.5], [1.66, 1.62], [1.5, 1.62], [1.36, 0.8], [0, 0.6]], 26).clone().rotateZ(-PI / 2)), B, GLAZE); for (const q of [-1, 1]) k.add(box(0.24, 2.2, 0.12, 0.04), A, METAL, 0, -1.05, q * 1.12); k.add(box(0.5, 0.14, 2.3, 0.04), A, METAL, 0, -2.0, 0); });
  const o = new THREE.Mesh(k.geo(0), out(craftMat({ some: 'floodlights' }))); o.name = 'floodlights'; o.scale.setScalar(s); W.add(o, xw + 2.0 * s, z - 45.6 * s, { y: 18.6 * s }); return V;
}
