// The other café with the ground plan of cafe.js: in Itomori, where there is none, some of the village saw one out of logs. A platform of
// split trunks on stilts, on the lake side of the lane between the shrine gate and the school; one looks over it at the clock tower
// and the water. Tables are slices of a thick trunk, chairs are stumps; the board says カフェ, everything costs nothing.
//
//   yield* cafelogs(W, b0, b1, { people: true, seed, ...what town() takes })      with light.gold and TERRACE of cafe.js. It brings the town with it
//   Every tap: a stroke of the saw, or a table with its stumps comes to stand. After nine taps all are there.
//   Gives back { at(x, z), turn, saw, T }: the terrace's own frame, as cafe()'s (a figure on chair a of table T: spot(T, a), turned by
//   turn + look, its feet at height FLOOR); saw: { x, z, look }, where somebody with a saw stands; T: what town() gives back
import * as THREE from 'three';
import { Kit, craft, box, tube, rod, cyl, lathe, ball, once, held, tween, ease, WOOD, METAL, CLOTH, GLAZE, PAINT as FLAT } from 'models/core.js';
import { ring, rng, lerp, corners, K as BEAT, PI, TAU } from './land.js';
import { STEP } from './vale.js';
import { town } from './town.js';
import { motes } from './air.js';
import { slim, merge } from './rooftop.js';
import { crowd } from './folk.js';
import { MOVES } from './folkrig.js';
import { PLAN, TOP, SEAT, spot, doing, pic, pics, lampRun } from './cafe.js';

const Q = PI / 2, Y = 0.24, WING = 7.2, FRONT = 9.0;                  // Y: the terrace of cafe.js stands on a pavement as high; WING: the part to the left that is still being laid; FRONT: metres from the middle of the lane
const SAW = { x: 0.92, z: 3.5 };                                      // where the saw goes through the trunk: in the way in, behind the gate
export const FLOOR = Y + PLAN.y, SITE = -42;                          // SITE: where on the lane its middle is (itomori.js)
const C = { bark: 0x6a4a35, dark: 0x4e3728, cut: 0xe2bd88, pale: 0xeccb98, pole: 0xc79a68, peeled: 0xc99a66, rope: 0xcdb98c, iron: 0x6d747a };

// ---------------------------------------------------------------- wood as it comes from the saw
// the cut end of a trunk: rings, a darker rim, a crack; it looks to +z. half: only its lower half
const cutEnd = (half = false) => once('cutend' + half, () => half ? new THREE.RingGeometry(0.02, 1, 10, 5, PI, PI) : new THREE.RingGeometry(0.02, 1, 22, 8));
const year = (x, y) => { const d = Math.hypot(x * 1.06 - 0.05, y + 0.04); return d > 0.93 ? 0.55 : (0.90 + 0.10 * Math.sin(d * 34)) * (Math.abs(Math.atan2(y, x) - 0.7) < 0.09 && d > 0.3 ? 0.62 : 1); };
const end = (k, r, x, y, z, o = {}) => k.add(cutEnd(o.half), C.cut, FLAT, x, y, z, { ...o, s: r, tint: year, v: 0.10 });
const rough = (n = 10) => once('trunk' + n, () => { const g = new THREE.CylinderGeometry(1, 1, 1, n, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals(); return g; });
// a whole log from z = 0 to l, both ends cut
const log = (k, r, l, x, y, z, o = {}) => k.at(x, y, z, o, () => { k.add(rough(), C.bark, WOOD, 0, 0, l / 2, { rx: Q, sx: r, sy: l, sz: r, g: 1, v: 0.3 }); end(k, r * 0.97, 0, 0, l); end(k, r * 0.97, 0, 0, 0, { ry: PI }); });
// a trunk split in two, the flat side up at y = 0, from z = 0 to l
const halfLog = (k, r, l, x, y, z, o = {}) => k.at(x, y, z, o, () => { k.add(once('halftrunk', () => new THREE.CylinderGeometry(1, 1, 1, 7, 1, true, Q, PI).rotateX(-Q).rotateZ(0)), C.bark, WOOD, 0, -0.01, l / 2, { sx: r, sy: r, sz: l, g: 2, v: 0.25 }); k.add(slim(r * 1.96, 0.05, l), C.cut, WOOD, 0, -0.025, l / 2, { g: 2, v: 0.24 }); end(k, r * 0.98, 0, -0.03, l + 0.004, { half: true }); });
// a piece of trunk standing on end, h high; col: with its bark on or peeled
const block = (k, r, h, x = 0, y = 0, z = 0, { col = C.bark, ...o } = {}) => k.at(x, y, z, o, () => { k.add(rough(14), col, WOOD, 0, h / 2, 0, { sx: r, sy: h, sz: r, g: 1, v: 0.25, tint: (a, b) => 0.9 + 0.2 * b }); end(k, r * 0.985, 0, h, 0, { rx: -Q }); });

const stump = (n) => once('stump' + n, () => { const k = new Kit(4 + n); block(k, 0.40, SEAT, 0, 0, 0, { col: n ? C.peeled : 0x8a6547 }); return k.geo(0.25, 0.4); });
const slab = () => once('slab', () => { const k = new Kit(6); block(k, 0.34, TOP - 0.16, 0, 0, 0, { col: C.peeled }); k.add(rough(20), 0x8a6547, WOOD, 0, TOP - 0.10, 0, { sx: 0.72, sy: 0.20, sz: 0.72, g: 1 }); end(k, 0.715, 0, TOP, 0, { rx: -Q }); return k.geo(0.35, 0.6); });

// what stands on a table: a jar with flowers from the edge of the lane, mugs of enamel, a flask, persimmons
const jar = (k, x, z, c, n = 5) => k.at(x, 0, z, {}, () => { k.add(lathe([[0, 0], [0.075, 0], [0.085, 0.03], [0.085, 0.15], [0.06, 0.18], [0.065, 0.21], [0.055, 0.21], [0, 0.10]], 14), 0xcfe3e0, GLAZE); for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.05 + 0.03 * (i % 3), h = 0.40 + 0.06 * (i % 3), x1 = Math.sin(a) * q * 2.4, z1 = Math.cos(a) * q * 2.4; k.add(tube([[0, 0.05, 0], [x1 * 0.4, h * 0.6, z1 * 0.4], [x1, h, z1]], 0.007, 5, 4), 0x5f8a48, FLAT); for (let j = 0; j < 7; j++) { const e = j / 7 * TAU; k.add(ball(6), c, CLOTH, x1 + Math.sin(e) * 0.045, h + 0.01, z1 + Math.cos(e) * 0.045, { sx: 0.030, sy: 0.010, sz: 0.030 }); } k.add(ball(6), 0xf2c53d, FLAT, x1, h + 0.018, z1, { s: 0.022 }); } });
const mug = (k, x, z, c, ry = 0) => k.at(x, 0, z, { ry }, () => { k.add(lathe([[0, 0], [0.066, 0], [0.070, 0.02], [0.070, 0.15], [0.076, 0.155], [0.066, 0.152], [0.062, 0.03], [0, 0.12]], 16), c, GLAZE); k.add(tube([[0.068, 0.125, 0], [0.115, 0.115, 0], [0.115, 0.05, 0], [0.068, 0.035, 0]], 0.011, 10, 5), c, GLAZE); });
// (own: whoever drinks there has the mug in his hand)
const SET = [
  (k) => { jar(k, 0, -0.05, 0xf0a8c0); mug(k, 0.36, 0.14, 0xf4f0e6); mug(k, -0.34, 0.06, 0x3f6f9a, 2); }, (k) => { jar(k, 0.10, 0.12, 0xf6f2ea, 4); mug(k, -0.30, 0.12, 0xb8483a, 3); },
  (k) => { jar(k, 0, 0.02, 0xd8403a, 6); mug(k, 0.38, 0.10, 0xf4f0e6); mug(k, -0.38, 0.12, 0xf4f0e6, 3); mug(k, 0.10, -0.42, 0x3f6f9a, 1); }, (k) => { for (let i = 0; i < 4; i++) { const a = i * 1.6; k.add(ball(12), 0xe8792c, GLAZE, i < 3 ? Math.sin(a) * 0.09 : 0, i < 3 ? 0.075 : 0.20, i < 3 ? Math.cos(a) * 0.09 : 0, { sx: 0.088, sy: 0.070, sz: 0.088 }); k.add(ball(6), 0x6a8a44, CLOTH, i < 3 ? Math.sin(a) * 0.09 : 0, i < 3 ? 0.143 : 0.268, i < 3 ? Math.cos(a) * 0.09 : 0, { sx: 0.04, sy: 0.010, sz: 0.04 }); } mug(k, -0.34, -0.1, 0xf4f0e6, 2); },
  (k, own) => { k.add(cyl(0.085, 0.085, 0.34, 16), 0x4f7f74, METAL, 0.05, 0.17, -0.2); k.add(cyl(0.075, 0.08, 0.12, 16), 0xe6e2d6, METAL, 0.05, 0.40, -0.2); if (!own) mug(k, 0.36, 0.05, 0xf4f0e6); jar(k, -0.2, 0.2, 0xf0a8c0, 3); }, (k, own) => { mug(k, -0.24, 0.28, 0xf4f0e6, 3); if (!own) mug(k, 0.36, 0.02, 0xb8483a); jar(k, 0.02, -0.18, 0xf6f2ea); },
  (k) => { jar(k, 0.05, -0.10, 0xd8403a, 4); mug(k, -0.34, 0.08, 0x3f6f9a, 3); }, (k) => { jar(k, 0, 0, 0xf0a8c0); mug(k, 0.36, 0.05, 0xf4f0e6); },
];

// ---------------------------------------------------------------- the platform: stilts, bearers, split trunks laid from the lake to the lane; the left part is not done yet
function platform(k, r, under) {
  const { w, d, y } = PLAN, x0 = -w / 2 - WING, x1 = w / 2; let n = 0;
  for (let x = x1 - 0.30; x > x0 + 0.2; n++) { const q = 0.255 + r() * 0.05; x -= q; const wing = x < -w / 2 - 0.2; if (!wing || x > -w / 2 - 4.9 || n % 4 === 1) { const a = wing ? r() * 0.5 : r() * 0.10, b = d + (r() - 0.5) * 0.20; halfLog(k, q, b - a, x, y - r() * 0.012, a, { ry: wing ? (r() - 0.5) * 0.03 : 0 }); } x -= q + 0.02; }
  for (const z of [0.9, d / 2, d - 0.9]) { log(k, 0.24, x1 - x0 + 0.5, x0 - 0.25, y - 0.58, z, { ry: Q }); }
  for (let x = x1 - 0.8; x > x0; x -= 5.05) for (const z of [0.9, d / 2, d - 0.9]) { const h = under(x, z), l = y - 0.75 - h + 0.4; if (l < 0.3) continue; k.add(rough(), C.bark, WOOD, x, h - 0.4 + l / 2, z, { sx: 0.23, sy: l, sz: 0.23, g: 1, v: 0.2 }); if (z < 1 && l > 2) rod(k, [x, h + 0.4, z], [x - 2.4, y - 0.75, z], 0.10, C.dark, WOOD); }
  // steps to the lane, of the same half trunks
  for (const [z, h] of [[d + 0.50, y * 0.55], [d + 1.15, 0.04]]) halfLog(k, 0.34, 4.6, -2.3, h, z, { ry: Q });
  // a rail of peeled poles to the lake and at both ends, tied with rope
  const post = (x, z, h = 1.75) => { k.add(cyl(0.085, 0.10, h, 9), C.pole, WOOD, x, y + h / 2 - 0.1, z, { v: 0.2 }); for (const q of [0.85, 1.45]) k.add(cyl(0.125, 0.125, 0.13, 9), C.rope, CLOTH, x, y + q, z); }, run = (a, b) => { for (const q of [0.85, 1.45]) rod(k, [a[0], y + q, a[1]], [b[0], y + q + (r() - 0.5) * 0.06, b[1]], 0.062, C.pole, WOOD); };
  const P = [[x1 - 0.25, d - 0.5], [x1 - 0.25, d / 2], ...Array.from({ length: 9 }, (_, i) => [lerp(x1 - 0.25, -w / 2 + 0.1, i / 8), 0.25])]; P.forEach((p, i) => { post(...p); if (i) run(P[i - 1], p); });
}
// what lies about where they work: the pile of trunks, the trestle, an axe in its block, a bucket of paint, shavings
const trestle = (k, x, z) => { for (const e of [-0.95, 0.95]) { for (const f of [-1, 1]) rod(k, [x + e, 0, z + f * 0.62], [x + e, 1.62, z - f * 0.42], 0.075, C.pole, WOOD); } rod(k, [x - 0.95, 0.62, z + 0.18], [x + 0.95, 0.62, z + 0.18], 0.055, C.pole, WOOD); };
function work(k, r, bx) {
  const { y, d } = PLAN; k.at(0, y, 0, {}, () => {
    for (const [row, n] of [[0, 3], [1, 2], [2, 1]]) for (let i = 0; i < n; i++) log(k, 0.34, 4.3 + r() * 0.5, bx - 2.1 + (i + row / 2) * 0.70, 0.33 + row * 0.60, 0.5 + r() * 0.3); for (const e of [-0.45, 1.85]) k.add(cyl(0.07, 0.07, 1.1, 8), C.pole, WOOD, bx - 2.1 + e, 0.5, 2.6);
    trestle(k, 0.3, SAW.z); block(k, 0.46, 0.85, bx + 2.35, 0, 3.4); k.at(bx + 2.35, 0.86, 3.4, { rz: 0.55 }, () => { k.add(slim(0.42, 0.24, 0.06), C.iron, METAL, 0.06, 0.06, 0); rod(k, [0.16, 0.06, 0], [0.95, 0.85, 0], 0.035, 0xb98550, WOOD); });
    for (let i = 0; i < 3; i++) block(k, 0.40, SEAT, bx - 1.9 + i * 0.95, 0, 8.05 + (i % 2) * 0.1);                                             // sawn already
    for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 1.7 * Math.sqrt(r()); k.add(slim(0.10 + r() * 0.10, 0.02, 0.05 + r() * 0.05), C.pale, FLAT, 0.9 + Math.sin(a) * q * 1.2, 0.02 + r() * 0.02, SAW.z + 0.2 + Math.cos(a) * q, { ry: r() * TAU, rx: (r() - 0.5) * 0.8 }); } for (const [x, z, s] of [[0.62, 0.05, 0.62], [0.95, 0.4, 0.34]]) k.add(ball(12), C.pale, FLAT, 0.3 + x, 0.0, SAW.z + z, { sx: s, sy: s * 0.24, sz: s * 0.8 });
  });
  k.at(-3.5, y, d - 0.5, {}, () => { k.add(lathe([[0, 0], [0.15, 0], [0.18, 0.32], [0.19, 0.33], [0.165, 0.33], [0, 0.24]], 16), 0xb9c0c2, METAL); k.add(cyl(0.16, 0.16, 0.01, 16), 0xf6f0e2, GLAZE, 0, 0.27, 0); rod(k, [0.05, 0.2, 0.03], [0.22, 0.62, 0.10], 0.018, 0xb98550, WOOD); });
}
const sawOf = () => once('frame saw', () => { const k = new Kit(3); k.add(slim(2.0, 0.09, 0.012), 0xc3cace, METAL, 0, 0, 0); for (const e of [-1, 1]) k.add(box(0.07, 0.95, 0.06, 0.015), 0xb0703e, WOOD, e * 1.02, 0.32, 0); k.add(box(2.04, 0.07, 0.05, 0.015), 0xb0703e, WOOD, 0, 0.36, 0); rod(k, [-1.02, 0.76, 0], [1.02, 0.76, 0], 0.016, C.rope, CLOTH); return k.geo(0); });

// ================================================================ the café by the lake
export function* cafelogs(W, b0, b1, { people = true, seed = 16, name = 'the café of logs', ...rest } = {}) {
  const half = PLAN.w / 2, ahead = ((b1 - b0) / 2 - BEAT) / BEAT * STEP + 22, spare = (s, r) => r > 5.6 && r < 8.5 ? s > SITE - half - 1.4 && s < SITE + half + WING + 1.4 : r >= 8.5 ? r < 70 && s > SITE - half - 40 && s < 110 : r > -7.35 && r < 0 || r > -16 && r < -9;       // (no rail before it; no tree on the lake side, one shall see the tower and the water; nothing between it and the camera)
  const T = yield* town(W, b0, b1, { time: 'dusk', seed, where: SITE - ahead, ...rest, people: false, spare }); const here = W.side(b0, 0, 0), off = (a, p) => Math.max(a - p, 0, p - a - 36.8);
  W.whole(T.hills, T.wat, ...T.land.filter((o) => Math.hypot(off(o.position.x, here.x), off(o.position.z, here.z)) > 44));      // (chapter 2 comes here out of a closed room: as soon as its wall is gone one sees the slope, the hills and the lake. Nearer than 44 m the slope would come up through the floor of that room)
  const { L, F, H } = T, r = rng(seed * 7 + 3), r1 = rng(5);
  // straight, though the lane bends a little: as near as its nearest corner lets it
  const bc = F.beat(SITE), a = L.bank(bc - 1.6, 0), e = L.bank(bc + 2.0, 0), l = Math.hypot(e.x - a.x, e.z - a.z), DX = (e.x - a.x) / l, DZ = (e.z - a.z) / l, RY = Math.atan2(DX, DZ), m = L.mid(bc); let out = FRONT;
  const local = (x, z) => { const s = out + PLAN.d - z; return { x: m.x - DX * x - DZ * s, z: m.z - DZ * x + DX * s }; }; for (let i = 0; i < 40; i++) { let ok = true; for (let x = -half - WING; x <= half; x += 1) { const q = local(x, PLAN.d + (Math.abs(x) < 3 ? 1.6 : 0.2)); if (W.gap(q.x, q.z) < 2.3) ok = false; } if (ok) break; out += 0.2; }
  const G = new THREE.Group(), turn = RY + Q, g0 = local(0, 0), put = (o, x, z, y = PLAN.y, ry = 0) => { const q = local(x, z); W.add(o, q.x, q.z, { y: Y + y, ry: turn + ry }); return o; }; G.name = name; yield;
  const K = new Kit(seed), P = [], lit = [], bx = -half - 3.0; platform(K, r, (x, z) => { const q = local(x, z); return H(q.x, q.z) - Y; }); work(K, r, bx); yield;
  // the gate over the steps with the board, hung by two ropes; the menu on an easel of sticks, where the other café has its chalk
  { const y = PLAN.y; for (const s of [-1, 1]) { k2(K, s * 2.75, y, PLAN.d - 0.35); } log(K, 0.12, 6.6, -3.3, y + 4.55, PLAN.d - 0.35, { ry: Q }); for (const s of [-1, 1]) rod(K, [s * 1.45, y + 4.5, PLAN.d - 0.35], [s * 1.45, y + 4.02, PLAN.d - 0.33], 0.022, C.rope, CLOTH); K.add(box(3.84, 1.50, 0.09, 0.03), 0xb98a58, WOOD, 0, y + 3.28, PLAN.d - 0.33, { g: 0 }); P.push(pic('logs', 3.68, 1.38, 0, y + 3.28, PLAN.d - 0.275)); }
  K.at(4.7, -0.24, PLAN.d + 0.95, { ry: -0.30 }, () => { for (const s of [-1, 1]) rod(K, [s * 0.62, 0, 0.16], [s * 0.16, 2.3, -0.14], 0.045, C.pole, WOOD); rod(K, [0, 0, -0.75], [0, 2.15, -0.14], 0.045, C.pole, WOOD); rod(K, [-0.75, 0.82, 0.13], [0.75, 0.82, 0.13], 0.045, C.pole, WOOD); K.add(box(1.52, 1.24, 0.05, 0.015), 0xa87748, WOOD, 0, 1.50, 0.075, { rx: -0.14 }); }); { const c = Math.cos(-0.30), s = Math.sin(-0.30); P.push(pic('paper', 1.36, 1.09, 4.7 + s * 0.118, 1.27, PLAN.d + 0.95 + c * 0.118, { rx: -0.14, ry: -0.30 })); }
  // poles at the corners, the lamps of last year's festival between them
  { const z = PLAN.d - 0.35, y = PLAN.y; for (const x of [-half + 0.1, half - 0.25]) K.add(cyl(0.07, 0.10, 5.2, 9), C.pole, WOOD, x, y + 2.6, z); for (const x of [-half + 0.1, half - 0.25]) K.add(cyl(0.06, 0.09, 4.4, 9), C.pole, WOOD, x, y + 2.2, 0.25); lampRun(K, [-half + 0.1, y + 5.1, z], [-2.75, y + 4.6, z], 0.45, lit); lampRun(K, [2.75, y + 4.6, z], [half - 0.25, y + 5.1, z], 0.5, lit); for (const x of [-half + 0.1, half - 0.25]) lampRun(K, [x, y + 5.1, z], [x, y + 4.3, 0.25], 0.35, lit); }
  const body = craft(K.geo(0.1, 0.3)); body.name = 'platform of logs'; const bulbs = new THREE.Mesh(merge(lit), once('logbulb', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.8) }))); bulbs.name = 'lamps'; G.add(body, bulbs, pics(P, 'signs')); W.add(G, g0.x, g0.z, { y: Y, ry: turn }); W.solids.add(body, W.cur, { fix: true }); yield;
  // ---- on the trestle: the trunk, the saw in it
  const trunk = new Kit(9); log(trunk, 0.30, 3.6, 0, 0, -1.8); const tr = craft(trunk.geo(0)); tr.name = 'trunk on the trestle'; put(tr, 0.3, SAW.z + 0.1, PLAN.y + 1.24, Q); const saw = craft(sawOf()); saw.name = 'saw'; put(saw, SAW.x, SAW.z + 0.1, PLAN.y + 1.46, 0); saw.rotation.y = turn + Q; const sx = saw.position.x, sz = saw.position.z, sy = saw.position.y;
  const st = held({ n: 0 }), dust = motes(W, { n: 0, colour: 0xf2d49c, size: 0.10, seed: 8, add: false, op: 0.95, spread: 1.0, up: 0.9, drift: [0, -0.1, 0] }), q0 = local(SAW.x, SAW.z + 0.3), kerf = () => 0.05 * (st.n % 6);
  const stroke = () => { st.n++; const y1 = sy - kerf(); dust.burst(q0.x, Y + PLAN.y + 1.0, q0.z, 26); tween(0.46, (t) => { const s = Math.sin(t * TAU) * 0.62; saw.position.set(sx + DZ * s * -1, lerp(saw.position.y, y1, t), sz + DX * s); }); };
  // ---- tables and stumps. Two tables stand when we come; the others come in one after the other, dropped the last bit, with a thud
  const sets = PLAN.tables.map((t, i) => { const L = [], tk = new Kit(60 + i); tk.at(0, TOP, 0, { s: 1.45 }, () => SET[i](tk, people && !!MOVES.sip)); const o = new THREE.Group(), tb = craft(slab()), on = craft(tk.geo(0)); on.name = 'what is on the table'; o.name = 'table of a slice'; o.add(tb, on); L.push(put(o, t[0], t[1], PLAN.y, i * 1.3)); on.rotation.y = -i * 1.3; for (const c of t[2]) { const q = spot(t, c), s = craft(stump((i + L.length) % 3 ? 1 : 0)); s.name = 'stump'; L.push(put(s, q.x + Math.sin(c) * 0.42, q.z + Math.cos(c) * 0.42, PLAN.y, r1() * TAU)); } return L; });
  const come = (L) => L.forEach((o, j) => tween(0.42, (t) => { const f = Math.min(1, t / 0.62), h = f < 1 ? 1.5 * (1 - f * f) : 0.12 * Math.sin((t - 0.62) / 0.38 * PI); o.visible = true; o.position.y = Y + PLAN.y + h; }, j * 0.07)); const HERE = [4, 5], LATER = [3, 2, 7, 6, 1, 0]; for (const i of LATER) for (const o of sets[i]) o.visible = false;
  { const T0 = corners(b0 + 0.3 * BEAT, b1); let i = 0; T0.forEach((q, n) => { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xfff0c8, power: 0.5 }), what = n % 3 === 0 || i >= LATER.length ? null : LATER[i++]; W.onTap(q.beat, () => { o.go(); if (what === null) stroke(); else come(sets[what]); }); }); } yield;
  // ---- who does it: people of the village, nobody one knows
  if (people) { const L = [], stand = (x, z, look, own) => { const q = local(x, z); L.push([q.x, q.z, turn + look, 0, 1, own, FLOOR]); }, sit = (i, j, own) => { const t = PLAN.tables[i], q = spot(t, t[2][j]); stand(q.x, q.z, q.look, own); };
    stand(SAW.x, SAW.z - 1.15, 0, { who: 'schoolM', pose: 'hands' }); stand(bx - 1.9, 6.6, 1.2, { who: 'casualM', pose: 'stand' }); sit(4, 0, { who: 'schoolF', pose: doing('hear', 'chin') }); sit(5, 0, { who: 'oldM', pose: doing('sip', 'sit') }); sit(5, 1, { who: 'oldF', pose: doing('chat', 'attend') }); stand(3.6, PLAN.d - 1.0, -2.5, { who: 'schoolF', pose: 'point' }); crowd(W, L, { seed: seed + 2, y: FLOOR, wear: 'school', fine: 14 }); }
  return { at: local, turn, saw: { x: SAW.x, z: SAW.z - 1.15, look: 0 }, T };
}
// a post of the gate: a trunk with the stub of a branch
function k2(k, x, y, z) { k.add(rough(), C.bark, WOOD, x, y + 2.3, z, { sx: 0.15, sy: 4.8, sz: 0.15, g: 1 }); end(k, 0.145, x, y + 4.7, z, { rx: -Q }); rod(k, [x, y + 3.6, z], [x - Math.sign(x) * 0.8, y + 4.5, z], 0.06, C.pole, WOOD); }
