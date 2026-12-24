// The long stairs of the last scene: narrow and steep, thirty-six steps between old walls, three red rails, a warm band of sun
// that crosses them slantwise because of the house on the right. Left of them masonry under bushes and rough stone higher up,
// right of them a parapet, a plastered house, a mirror on its orange post. Above, where they end, pale houses in the light.
//
//   const hill = yield* steps(W, { x, z, ry }, seen);     x, z: the middle of the lowest step; ry: which way they climb (PI / 4: up the picture)
//   hill = { at(left, into) -> { x, z }, HT, LEN }        metres to the left of the middle and into the picture; how high they end, how long they are
// In here everything stands in the stairs' own measure: x to the left as one looks up, y up, z into the hill.
import * as THREE from 'three';
import { mesh, Kit, craft, box, once, METAL, PAINT as FLAT, tube, rod } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeUtilityPole, makeCornerMirror, makeHouse } from 'models/street.js';
import { rng, PI, TAU } from './land.js';
import { wires } from './city.js';
import { groundMat, PAINT } from '../engine/ground.js';

const N = 36, RISE = 0.40, TREAD = 0.62, HW = 4.2, HT = N * RISE, LEN = N * TREAD, on = (z) => Math.max(0, Math.min(HT, z / TREAD * RISE));
const G = 84, RED = 0xd0605c, IRON = 0x8a9096;
// a flat shape in (z, y) drawn out along x from x0 to x1
const slab = (pts, x0, x1) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(PI / 2).translate(x0, 0, 0); g.deleteAttribute('uv'); return g; };
// a lath, a pane, a line on a wall: the same box without its bevel (12 triangles instead of 44)
const thin = (w, h, d) => once(`steps thin${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`, () => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); return g; });
// a rough stone, five kinds
const stone = (k) => once('steps stone' + k, () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, r = rng(k * 17 + 3), D = Array.from({ length: 7 }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize()), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let q = 1; for (const d of D) q = Math.min(q, 0.74 / Math.max(0.2, v.dot(d))); v.multiplyScalar(0.55 + 0.45 * q); p.setXYZ(i, v.x, v.y, v.z); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; });

// ---------------------------------------------------------------- the stairs themselves
function flight() {
  const k = new Kit(9), r = rng(5);
  for (let i = 0; i < N; i++) { const y = (i + 1) * RISE, z = i * TREAD, w = 0.94 + 0.10 * r(); k.add(thin(HW * 2, RISE + 0.1, 0.3), 0xbba89d, FLAT, 0, y - RISE / 2 - 0.05, z + 0.17); k.add(box(HW * 2, 0.09, TREAD + 0.12, 0.02), new THREE.Color(0xe8d6c6).multiplyScalar(w).getHex(), FLAT, 0, y - 0.045, z + TREAD / 2 - 0.02, { v: 0.08 }); k.add(thin(HW * 2, 0.045, 0.10), 0xf8ecdc, FLAT, 0, y - 0.012, z + 0.02); }
  // what is under them, and the kerb on the left: low, with a joint every few steps
  k.add(slab([[0.3, -0.4], [LEN, HT - 0.5], [LEN + 14, HT - 0.5], [LEN + 14, -0.4]], -HW, HW), 0x8d8078, FLAT); k.add(box(HW * 2 + 1.2, 0.3, 15, 0.03), 0xc9bcae, FLAT, 0, HT - 0.15, LEN + 7.5);
  for (let i = 0; i < 6; i++) { const a = i * LEN / 6, b = (i + 1) * LEN / 6 - 0.05; k.add(slab([[a, on(a) - 0.6], [a, on(a) + 0.62], [b, on(b) + 0.62], [b, on(b) - 0.6]], HW, HW + 0.55), 0xc4b8aa, FLAT, 0, 0, 0, { v: 0.12 }); }
  // the parapet on the right: high, in four pieces that step up, a coping on each
  for (let i = 0; i < 5; i++) { const a = i * LEN / 5 - (i ? 0 : 0.7), b = (i + 1) * LEN / 5 - 0.04, up = 2.2 + 0.3 * (i % 2), y0 = on(a) + up, y1 = on(b) + up; k.add(slab([[a, -0.2], [a, y0], [b, y1], [b, -0.2]], -HW - 0.75, -HW - 0.02), 0xa89c92, FLAT, 0, 0, 0, { v: 0.14 }); k.add(slab([[a - 0.06, y0], [a - 0.06, y0 + 0.16], [b, y1 + 0.16], [b, y1]], -HW - 0.85, -HW + 0.06), 0xcabfb2, FLAT); }
  const o = craft(k.geo(0, 1)); o.name = 'stairs'; return o;
}
// three rails: posts, a hand rail that turns down at both ends, two thinner bars below it; broken once, as they are
function rails() {
  const k = new Kit(10), top = 1.86, bars = [[1.86, 0.082], [1.18, 0.05], [0.56, 0.05]], parts = [[0.1, 7.6], [8.1, 15.2], [15.7, LEN + 1.6]], y = (z) => z < 0 ? 0 : on(z) + RISE * 0.5;
  for (const x of [-HW + 0.30, 0, HW - 0.30]) for (const [a, b] of parts) {
    for (const [h, q] of bars) { const P = [[x, y(a) + (h === top ? 0.02 : h), a - (h === top ? 0.02 : 0)]]; if (h === top) P.push([x, y(a) + h * 0.86, a - 0.03], [x, y(a) + h + 0.02, a + 0.16]); const n = 4; for (let i = 1; i < n; i++) { const z = a + (b - a) * i / n; P.push([x, y(z) + h, z]); } if (h === top) P.push([x, y(b) + h, b - 0.16], [x, y(b) + h * 0.86, b + 0.03], [x, y(b), b + 0.02]); else P.push([x, y(b) + h, b]); k.add(tube(P, q, 34, 8), RED, METAL); }
    const n = Math.round((b - a) / 1.9); for (let i = 1; i < n; i++) { const z = a + (b - a) * i / n; k.add(box(0.12, top, 0.12, 0.03), 0xb95250, METAL, x, y(z) + top / 2, z); k.add(thin(0.26, 0.05, 0.26), 0x8a8a8a, METAL, x, on(z) + RISE * 0.55, z); } }
  const o = craft(k.geo(0, 1)); o.name = 'stair rails'; return o;
}

// ---------------------------------------------------------------- the slope beside them, in steps of its own. Masonry below, rough stone above, a plain wall at the top
const TERRACE = { left: [[2.4, 0, 5.2], [10.4, 5.2, 10.2], [18.6, 10.2, HT]], right: [[14.8, 0, 10.6], [20.6, 10.6, HT]] };
function walls(low) {
  const k = new Kit(12), r = rng(31), TON = [0xb09a86, 0x9d8875, 0xc2ad98, 0x8d7c6d, 0xa79c8a], ROCK = [0xb8a994, 0xa3978a, 0xc9b9a2, 0x958b82, 0xbca283];
  const blocks = (x0, x1, z, y0, y1) => { k.add(box(x1 - x0, y1 - y0, 0.5, 0.02), 0x5f554d, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.42); const h = 0.86; for (let y = y0, j = 0; y < y1 - 0.2; y += h, j++) for (let x = x0 + (j % 2 ? -0.5 : 0); x < x1; x += 1.28) { const a = Math.max(x0, x), b = Math.min(x1, x + 1.22); if (b - a < 0.2) continue; k.add(box(b - a, Math.min(h, y1 - y) - 0.06, 0.5, 0.06), TON[Math.floor(r() * 5)], FLAT, (a + b) / 2, y + Math.min(h, y1 - y) / 2, z + r() * 0.05 + (y - y0) * 0.05, { v: 0.16 }); } };
  const rough = (x0, x1, z, y0, y1) => { k.add(box(x1 - x0, y1 - y0, 0.6, 0.02), 0x84776a, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.6); for (let y = y0 + 0.3, j = 0; y < y1; y += 0.82, j++) for (let x = x0 + 0.4 + (j % 2) * 0.5; x < x1; x += 1.0 + r() * 0.3) { const s = 0.78 + 0.26 * r(); k.add(stone(Math.floor(r() * 5)), ROCK[Math.floor(r() * 5)], FLAT, x + (r() - 0.5) * 0.2, y + (r() - 0.5) * 0.16, z + 0.22 + (y - y0) * 0.10, { sx: s * 1.05, sy: s * 0.78, sz: 0.5, ry: r() * 6, rz: r() * 0.8, v: 0.2 }); } };
  const plain = (x0, x1, z, y0, y1, c) => { k.add(box(x1 - x0, y1 - y0, 0.6, 0.02), c, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.3, { v: 0.08 }); for (let x = x0 + 3; x < x1; x += 3) k.add(thin(0.05, y1 - y0, 0.05), 0x8f857c, FLAT, x, (y0 + y1) / 2, z); k.add(box(x1 - x0 + 0.1, 0.22, 0.8, 0.03), 0xd6cabb, FLAT, (x0 + x1) / 2, y1 + 0.05, z + 0.3); };
  const F = 30; { const [a, b, c] = TERRACE.left; blocks(HW + 0.55, F, a[0], a[1], a[2]); rough(HW + 0.55, low ? 16 : 22, b[0], b[1], b[2]); plain(low ? 16 : 22, G, b[0], b[1], b[2], 0xb3a698); plain(HW + 0.55, G, c[0], c[1], c[2], 0xbfb2a4); } { const [a, b] = TERRACE.right; blocks(-F, -HW - 0.75, a[0], a[1], a[2]); plain(-G, -F, a[0], a[1], a[2], 0xa99c8e); plain(F, G, TERRACE.left[0][0], 0, 5.2, 0xa99c8e); plain(-G, -HW - 0.75, b[0], b[1], b[2], 0xb9ad9f); }
  // a net fence along the upper edges
  for (const [x0, x1, z, y] of [[HW + 0.7, 40, 18.9, HT], [-40, -HW - 0.9, 20.9, HT], [HW + 0.7, 30, 10.8, 10.2]]) { for (const h of [0.5, 1.0, 1.7]) k.add(thin(x1 - x0, 0.06, 0.06), IRON, METAL, (x0 + x1) / 2, y + h, z); for (let x = x0; x < x1; x += 2.2) k.add(thin(0.08, 1.8, 0.08), IRON, METAL, x, y + 0.9, z); }
  const o = craft(k.geo(0, 1)); o.name = 'stair walls'; return o;
}

// ---------------------------------------------------------------- a house as they stand there: a plain box with boards or plaster, a gutter, a pipe, windows with a sill and a hood
// w wide, d deep, h high; roof: flat, gable (its ridge along x). wins: [side f(ront) l(eft) r(ight), along, up, wide, high, kind]
export function home({ w = 8, d = 8, h = 8, tone = 0xc8ccc4, trim = 0xf0ece2, roof = 'flat', tile = 0x6a7686, boards = 0, joints = 0, wins = [], pipe = [], box: units = [], seed = 1 }) {
  return once('steps home' + JSON.stringify([w, d, h, tone, trim, roof, tile, boards, joints, wins, pipe, units]), () => {
    const k = new Kit(seed), c = new THREE.Color(tone), dark = c.clone().multiplyScalar(0.80).getHex(); k.add(box(w, h, d, 0.03), tone, FLAT, 0, h / 2, 0, { v: 0 });
    if (boards) for (let y = 0.4; y < h - 0.1; y += boards) { k.add(thin(w + 0.05, 0.035, 0.05), dark, FLAT, 0, y, -d / 2 - 0.01, { v: 0.1 }); for (const s of [-1, 1]) k.add(thin(0.05, 0.035, d + 0.05), dark, FLAT, s * (w / 2 + 0.01), y, 0, { v: 0.1 }); }
    if (joints) { for (let y = joints; y < h - 0.6; y += joints) k.add(thin(w + 0.03, 0.05, d + 0.03), dark, FLAT, 0, y, 0, { v: 0 }); for (let x = -w / 2 + joints; x < w / 2 - 0.5; x += joints) k.add(thin(0.05, h - 0.2, d + 0.03), dark, FLAT, x, h / 2, 0, { v: 0 }); }
    for (const [x, y] of units) { k.add(box(1.5, 1.05, 0.6, 0.05), 0xeceae4, FLAT, x, y, -d / 2 - 0.36); k.add(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 20).rotateX(PI / 2), 0x6c7884, FLAT, x - 0.25, y, -d / 2 - 0.68); for (let i = 0; i < 5; i++) k.add(thin(0.8, 0.03, 0.05), 0xdcdcd8, METAL, x - 0.25, y - 0.3 + i * 0.15, -d / 2 - 0.72); for (const q of [-0.5, 0.5]) k.add(thin(0.08, 0.1, 0.8), dark, METAL, x + q, y - 0.58, -d / 2 - 0.4); }
    k.add(box(w + 0.12, 0.5, d + 0.12, 0.02), 0x8c8680, FLAT, 0, 0.25, 0);
    if (roof === 'flat') { k.add(box(w + 0.36, 0.30, d + 0.36, 0.03), trim, FLAT, 0, h + 0.1, 0); k.add(box(w + 0.1, 0.55, 0.16, 0.02), tone, FLAT, 0, h + 0.5, -d / 2); for (const s of [-1, 1]) k.add(box(0.16, 0.55, d + 0.1, 0.02), tone, FLAT, s * w / 2, h + 0.5, 0); }
    else { const rh = d * 0.26, L = Math.hypot(d / 2 + 0.7, rh * (d / 2 + 0.7) / (d / 2)), a = Math.atan2(rh, d / 2); k.add(slab([[-d / 2, h], [0, h + rh], [d / 2, h]], -w / 2, w / 2), tone, FLAT); for (const s of [-1, 1]) { const y = h + rh / 2 - 0.35 * Math.sin(a) + 0.09, z = s * (d / 4 + 0.35 * Math.cos(a)); k.add(box(w + 1.1, 0.16, L, 0.03), tile, FLAT, 0, y, z, { rx: s * a }); for (let i = 0; i < Math.round((w + 1) / 0.62); i++) k.add(thin(0.14, 0.09, L), new THREE.Color(tile).multiplyScalar(1.16).getHex(), FLAT, -w / 2 - 0.35 + i * 0.62, y + 0.10, z, { rx: s * a }); } k.add(box(w + 1.2, 0.28, 0.34, 0.08), new THREE.Color(tile).multiplyScalar(0.85).getHex(), FLAT, 0, h + rh + 0.16, 0); }
    k.add(box(w + 0.7, 0.14, 0.18, 0.04), trim, METAL, 0, h - 0.02, -d / 2 - 0.36);
    for (const [side, u, y, ww, hh, kind = 'pane'] of wins) k.at(side === 'f' ? u : (side === 'l' ? 1 : -1) * w / 2, y, side === 'f' ? -d / 2 : u, { ry: side === 'f' ? 0 : side === 'l' ? -PI / 2 : PI / 2 }, () => {          // (each is made as if it looked at the viewer, -z)
      if (kind === 'bay') k.add(box(ww + 0.5, hh + 0.5, 0.8, 0.03), trim, FLAT, 0, 0, -0.4); const z = kind === 'bay' ? -0.82 : -0.02;
      k.add(box(ww + 0.24, hh + 0.24, 0.12, 0.02), trim, FLAT, 0, 0, z); k.add(thin(ww, hh, 0.06), 0x5f7f9c, 4, 0, 0, z - 0.05); k.add(thin(ww * 0.42, hh, 0.05), 0xb8d2e4, 4, -ww * 0.25, 0, z - 0.066); k.add(thin(0.09, hh, 0.08), trim, FLAT, 0, 0, z - 0.07); k.add(box(ww + 0.4, 0.1, 0.34, 0.02), trim, FLAT, 0, -hh / 2 - 0.14, z - 0.12);
      if (kind === 'bars' || kind === 'bay') for (let i = 0; i < 9; i++) k.add(thin(0.045, hh * 0.52, 0.045), 0xe6e4dc, METAL, -ww / 2 + ww * i / 8, -hh * 0.26, z - 0.42); if (kind === 'bars' || kind === 'bay') for (const q of [0, -hh * 0.5]) k.add(thin(ww + 0.1, 0.06, 0.06), 0xe6e4dc, METAL, 0, q, z - 0.42); else k.add(box(ww + 0.6, 0.09, 0.5, 0.02), dark, FLAT, 0, hh / 2 + 0.28, z - 0.2); });
    for (const [x, z] of pipe) { k.add(tube([[x, 0, z], [x, h * 0.45, z], [x, h - 0.5, z], [x, h - 0.1, z + 0.25]], 0.085, 14, 7), trim, METAL); for (const y of [1.2, h * 0.5, h - 1.2]) k.add(box(0.26, 0.09, 0.26, 0.02), dark, METAL, x, y, z); }
    const o = craft(k.geo(0.18, 2.5)); o.name = 'house'; return o; }).clone();
}

export function* steps(W, { x: X, z: Z, ry = PI / 4 }, seen = []) {
  const s = Math.sin(ry), c = Math.cos(ry), at = (l, i) => ({ x: X + c * l + s * i, z: Z - s * l + c * i }), put = (o, l, y, i, r = 0) => { const p = at(l, i); W.add(o, p.x, p.z, { y, ry: ry + r }); seen.push(o); return o; }, spot = (l, y, i, r = 0, k = 1) => { const p = at(l, i); return [p.x, y, p.z, ry + r, k]; }, many = (o, list, q) => { const m = W.many(o, list.map(a => spot(...a)), q); if (m) seen.push(...m); };
  put(flight(), 0, 0, 0); put(rails(), 0, 0, 0); yield; put(walls(W.low), 0, 0, 0); yield;
  // the ground of every terrace, and of the hill's top
  const lawn = groundMat(PAINT.grass, { colour: 0x7c9a4c }); for (const [l0, l1, y, i0, i1] of [[HW + 0.5, G, 5.2, 2.7, 10.8], [HW + 0.5, G, 10.2, 10.9, 19], [-G, -HW - 0.7, 10.6, 15.2, 21], [HW + 0.5, G, HT, 18.9, 90], [-G, -HW - 0.5, HT, 20.9, 90]]) { const g = mesh(new THREE.PlaneGeometry(l1 - l0, i1 - i0).rotateX(-PI / 2), lawn, 0, 0, 0, false); g.name = 'hill'; const p = at((l0 + l1) / 2, (i0 + i1) / 2); W.add(g, p.x, p.z, { y: y - 0.02, ry }); }
  { const g = mesh(new THREE.PlaneGeometry(HW * 2 + 1, 56).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 1 }), 0, 0, 0, false), p = at(0, LEN + 42); g.name = 'hill path'; W.add(g, p.x, p.z, { y: HT - 0.01, ry }); } yield;

  // ---- at the foot. The house on the right is what throws the slanting shadow
  put(home({ w: 9.6, d: 15, h: 11.4, tone: 0xd9d6d0, trim: 0xeeeae2, joints: 2.7, wins: [['f', -2.4, 8.3, 1.9, 2.0], ['f', 2.6, 9.0, 0.9, 0.9], ['l', -4.4, 8.4, 1.6, 1.6], ['f', -2.8, 2.8, 1.7, 1.8, 'bars']], pipe: [[4.72, -7.67], [-4.72, -7.67]], box: [[1.2, 5.6]], seed: 3 }), -HW - 6.0, 0, 5.7);
  put(home({ w: 10.5, d: 8, h: 6.9, tone: 0xb9c6cc, trim: 0xf2efe8, roof: 'gable', tile: 0x5d6f86, boards: 0.36, wins: [['f', -2.6, 5.0, 2.6, 1.7, 'bars'], ['f', 2.4, 5.0, 1.7, 1.5], ['f', 2.6, 1.9, 2.4, 2.0], ['l', 0, 5, 1.5, 1.4]], pipe: [[5.2, -4.2]], seed: 4 }), -21.6, 0, 6.6); yield;
  put(home({ w: 7.8, d: 7.0, h: 7.6, tone: 0xaab4a4, trim: 0xe9e8de, boards: 0.30, wins: [['f', 0.6, 5.3, 3.0, 2.3, 'bay'], ['f', 0.6, 1.8, 2.6, 1.6, 'bars'], ['r', -1.6, 5.2, 1.3, 1.6], ['r', 1.2, 2.2, 1.2, 1.4]], pipe: [[-3.75, -3.62]], seed: 5 }), 12.2, 0, 1.6);
  put(home({ w: 10, d: 8, h: 6.6, tone: 0xe9dfcc, trim: 0xf6f2e8, roof: 'gable', tile: 0x8f5f4c, boards: 0.36, wins: [['f', 2.2, 4.8, 2.6, 1.7, 'bars'], ['f', -2.6, 4.8, 1.7, 1.5], ['f', -2, 1.9, 2.4, 2.0]], pipe: [[-4.9, -4.2]], seed: 6 }), 22.4, 0, 3.4); yield;
  put(home({ w: 9, d: 8, h: 9.2, tone: 0xe2d8c8, trim: 0xf4f0e6, wins: [['f', -2.4, 7.0, 2.2, 1.7, 'bars'], ['f', 2.2, 7.0, 1.7, 1.5], ['f', -2.2, 3.4, 2.2, 1.7], ['f', 2.4, 3.2, 1.7, 1.5]], pipe: [[4.4, -4.2]], seed: 10 }), -33.4, 0, 6.8); put(home({ w: 11, d: 8, h: 6.8, tone: 0xc9b8a4, roof: 'gable', tile: 0x54647a, boards: 0.36, wins: [['f', -2.6, 4.9, 2.6, 1.7], ['f', 2.8, 4.9, 1.7, 1.5, 'bars'], ['f', 0, 1.9, 2.4, 2.0]], seed: 11 }), -46, 0, 6.8); put(home({ w: 10, d: 5, h: 6.0, tone: 0xdfe2de, roof: 'gable', tile: 0x84604e, wins: [['f', -2.4, 3.9, 2.4, 1.6], ['f', 2.4, 3.9, 1.7, 1.5]], seed: 12 }), -24, 10.6, 18.0);
  // on the ledges and at the top: small houses and, behind them, blocks of flats that the light eats up
  put(home({ w: 6.6, d: 5.2, h: 5.6, tone: 0xc4d2c4, trim: 0xf2f0e6, boards: 0.34, wins: [['f', -0.6, 3.6, 1.8, 1.6], ['r', 0, 3.6, 1.4, 1.5], ['f', 1.8, 1.4, 1.2, 1.3]], pipe: [[-3.2, -2.72]], seed: 7 }), 9.4, 5.2, 7.2); put(home({ w: 9, d: 6, h: 5.8, tone: 0xdcd6ca, roof: 'gable', tile: 0x5c6c7c, wins: [['f', -2, 3.8, 2.2, 1.5, 'bars'], ['f', 2, 3.8, 1.6, 1.4]], seed: 8 }), 20, 5.2, 7.4);
  put(home({ w: 8, d: 5.4, h: 5.4, tone: 0xd9e0e4, roof: 'gable', tile: 0x7a5648, boards: 0.34, wins: [['f', -1.8, 3.6, 2.0, 1.5], ['f', 1.8, 3.6, 1.5, 1.4, 'bars']], seed: 9 }), 13.4, 10.2, 15.0); yield;
  { const B = new Kit(14), r = rng(8); for (const [x, z, w, h, d, t] of [[9.5, 52, 15, 17, 10, 0xe8e6e0], [-9, 58, 16, 22, 11, 0xdfe4ea], [24, 60, 14, 26, 11, 0xe9e2d6], [-25, 52, 13, 15, 10, 0xe6e8ea], [2, 78, 18, 30, 12, 0xe4ebf2], [-40, 62, 15, 21, 11, 0xe9e4dc], [41, 56, 15, 19, 11, 0xdde4ea], [-56, 58, 16, 25, 11, 0xe6eaee], [-72, 52, 14, 17, 11, 0xeae4da], [58, 60, 16, 24, 11, 0xe8e6e0]]) { B.add(box(w, h, d, 0.05), t, FLAT, x, h / 2, z); for (let y = 2.4; y < h - 1; y += 3.0) { B.add(box(w * 0.94, 1.0, 0.5, 0.02), 0xf6f4ee, FLAT, x, y - 0.6, z - d / 2 - 0.3); for (let q = -w / 2 + 1.5; q < w / 2 - 0.8; q += 2.5) B.add(thin(1.7, 1.5, 0.1), r() < 0.5 ? 0xb9cde0 : 0xa6bed6, FLAT, x + q, y + 0.7, z - d / 2 - 0.04); } } const o = craft(B.geo(0, 1)); o.name = 'flats'; o.castShadow = false; o.material = once('steps haze', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x9db4d2, emissiveIntensity: 0.28 })); put(o, 0, HT, 0); }
  [[8.4, 27, 1, 2], [-12.4, 33, 3, 1], [19, 27.5, 5, 2], [-22, 29, 4, 2], [-34, 28, 0, 2], [30, 28, 2, 1]].forEach(([l, i, k, fl]) => put(makeHouse({ seed: k + 1, style: k, floors: fl }), l, HT, i, PI)); yield;

  // ---- small things in front: the shrine's name stone, the mirror, two poles with their boards and a lamp, the barrier at the top
  const t = new Kit(16); t.add(box(1.0, 4.3, 0.8, 0.10), 0xcdb795, FLAT, -HW - 1.35, 2.35, -3.0); t.add(box(1.5, 0.5, 1.2, 0.08), 0xa89c8c, FLAT, -HW - 1.35, 0.25, -3.0); for (let i = 0; i < 4; i++) { const y = 3.55 - i * 0.72; for (const [a, b, w, h] of [[0, 0.16, 0.42, 0.06], [0, -0.06, 0.34, 0.06], [-0.1, 0, 0.06, 0.44], [0.12, -0.12, 0.06, 0.26]]) t.add(thin(w, h, 0.03), 0x6d5c48, FLAT, -HW - 1.35 + a * (i % 2 ? -1 : 1), y + b, -3.41); }       // (strokes, no letters)
  for (const x of [-1.5, 1.5]) t.add(tube([[x - 0.8, HT, LEN + 3], [x - 0.8, HT + 1.5, LEN + 3], [x - 0.5, HT + 1.8, LEN + 3], [x + 0.5, HT + 1.8, LEN + 3], [x + 0.8, HT + 1.5, LEN + 3], [x + 0.8, HT, LEN + 3]], 0.07, 26, 7), 0xd8d4c4, METAL);
  // the boards on the left pole: a runner on green, a row of bars on blue
  const px = HW + 1.5, pz = -1.7; t.add(box(0.95, 1.1, 0.08, 0.02), 0x2f8f6a, FLAT, px, 4.0, pz - 0.30); t.add(box(0.95, 2.2, 0.08, 0.02), 0x2f6fb4, FLAT, px, 2.3, pz - 0.30); for (const [x, y, w, h, rz] of [[0.05, 4.32, 0.16, 0.16, 0.8], [0, 4.08, 0.14, 0.36, -0.3], [-0.12, 3.82, 0.34, 0.10, 0.7], [0.16, 3.80, 0.32, 0.10, -0.8], [0.18, 4.12, 0.26, 0.08, 0.4]]) t.add(thin(w, h, 0.03), 0xf4f6f2, FLAT, px + x, y, pz - 0.36, { rz }); for (let i = 0; i < 4; i++) t.add(thin(0.46, 0.09, 0.03), 0xf4f6f2, FLAT, px, 3.0 - i * 0.44, pz - 0.36), t.add(thin(0.09, 0.30, 0.03), 0xf4f6f2, FLAT, px + (i % 2 ? 0.1 : -0.1), 3.0 - i * 0.44, pz - 0.36);
  t.add(tube([[px, 6.6, pz], [px - 0.8, 6.9, pz - 0.1], [px - 1.5, 6.9, pz - 0.1]], 0.05, 12, 6), IRON, METAL); t.add(box(1.7, 0.2, 0.34, 0.05), 0xdfe3e2, METAL, px - 2.0, 6.86, pz - 0.1); t.add(box(1.5, 0.06, 0.2, 0.02), 0xffffff, FLAT, px - 2.0, 6.74, pz - 0.1);
  const small = craft(t.geo(0, 1)); small.name = 'stairs things'; put(small, 0, 0, 0); put(makeCornerMirror({}), -HW - 3.1, 0, -3.5, PI); yield;
  const P = [[px, 0, pz], [HW + 1.4, 5.2, 4.2], [-HW - 16.4, 0, -3.8], [HW + 2.6, HT, 23], [-HW - 2.8, HT, 23.5]]; for (const [l, y, i] of P) put(makeUtilityPole({ seed: 1 }), l, y, i);
  { const w = (a, b, da = 0, db = da) => { const p = at(P[a][0], P[a][2]), q = at(P[b][0], P[b][2]); return [[p.x, P[a][1] + 8.0 - da, p.z], [q.x, P[b][1] + 8.0 - db, q.z]]; }, far = (a, l, i, y) => { const p = at(P[a][0], P[a][2]), q = at(l, i); return [[p.x, P[a][1] + 8.0, p.z], [q.x, y, q.z]]; }; const o = wires([w(0, 2), w(0, 2, 0.7), w(0, 2, 1.3), w(0, 1), w(0, 1, 0.7), w(1, 2, 0.3, 0.2), w(1, 3), w(1, 3, 0.7), w(3, 4), w(3, 4, 0.7), w(2, 4), far(0, 34, -2, 8.4), far(2, -40, -2, 8.6), far(1, -HW - 1.2, 8, 10.2), far(0, 8.6, -1.9, 7.4), far(3, 40, 24, HT + 8), far(4, -44, 24, HT + 8)], { sag: 0.8, w: 0.034 }); W.add(o); seen.push(o); } yield;

  // ---- what grows: bushes that hang over the steps from both sides, green on every ledge, two trees that hold the picture
  const r = rng(23), B = [], bush = [M.makeBush({ seed: 2 }), M.makeBush({ seed: 5 })], half = (L, q) => L.filter((_, i) => i % 2 === q);
  const near = [[HW + 1.6, 0, -0.5, 0.4, 1.5], [HW + 3.0, 0, -0.9, 2, 1.9], [HW + 4.4, 0, -0.4, 4, 1.3], [-HW - 4.7, 0, -3.0, 1, 1.7], [-HW - 6.4, 0, -3.4, 3, 2.2], [-HW - 8.2, 0, -3.0, 5, 1.7], [18.4, 0, -1.2, 0, 1.5]]; for (const q of [0, 1]) many(bush[q], half(near, q));
  for (let i = 0; i < (W.low ? 12 : 18); i++) { const e = r(), left = i % 3 !== 0, [z, y] = left ? (e < 0.42 ? [3.2 + r() * 1.2, 5.2] : e < 0.8 ? [11.3 + r() * 1.4, 10.2] : [19.8 + r() * 2, HT]) : (e < 0.6 ? [15.6 + r() * 1.6, 10.6] : [21.8 + r() * 1.6, HT]), l = HW + 1.4 + Math.pow(r(), 1.4) * 26, p = at(left ? l : -l - 0.4, z); B.push([p.x, y, p.z, r() * TAU, 1.2 + r()]); }
  for (const q of [0, 1]) W.many(bush[q], half(B, q)); yield;      // (these do not show in the wet street: too high up)
  // (none close by on the right: it would throw its shade over the lit half of the steps)
  many(M.makeTree({ seed: 4, height: 7.4, style: 'round' }), [[HW + 3.4, 5.2, 3.6, 1, 0.72], [HW + 3.2, HT, 24, 3, 0.9], [-15.4, 0, -4.4, 2, 1.12]]);
  many(M.makeTree({ seed: 7, height: 7, style: 'round', far: true }), [[16.6, 10.2, 12.4, 5, 0.85], [27, 5.2, 5, 0.6, 1.0], [-14.6, 10.6, 17.4, 1.7, 0.9], [-27.5, 0, 1.4, 1.2, 1.1], [-39.6, 0, 3, 3, 1.1], [6.6, HT, 38, 3, 1.1], [-7.6, HT, 44, 0, 1.2], [-19, HT, 24, 1, 1.0], [-28, HT, 24, 4, 1.1], [23, HT, 24, 1, 1.1], [-34, 10.6, 17.6, 2, 1.0], [-44, HT, 25, 0, 1.2]]);
  // and far up, late in the spring, the last two cherry trees in flower
  many(M.makeCherry({ seed: 1, far: true }), [[15.5, HT, 22.5, 0, 1.15], [-23.6, HT, 23.4, 2, 1.2]]);
  return { at, HT, LEN };
}
