// What hangs and lies on the stalls of the festival, as one sees it standing before them: the paper lanterns under the edge, and
// on every counter another trade. All of it goes into one Kit (one mesh); the light is the feast's own (feast.js `shining`).
//   lanternGeo()                        one paper lantern, its middle at 0: paper white (tinted per instance), rings dark
//   goods(kit, no, put, rand)           the wares of stall `no`; put(u, v) -> { x, z, ry }: u along the counter 0..1, v metres behind the edge
import { THREE } from './vista.js';
import { PAINT, METAL, box } from 'models/core.js';

const PI = Math.PI;
// the paper is brightest at its belly, where the flame stands, and folds in ribs; a dark ring closes it above and below
export function lanternGeo(R = 0.25, h = 0.62) {
  const n = 12, rows = 10, P = [], C = [], I = [], ring = (r, y, c) => { for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI; P.push(r * Math.cos(a), y, r * Math.sin(a)); C.push(...c); } };
  const dark = [0.035, 0.03, 0.04]; ring(0.001, -h / 2 - 0.05, dark); ring(R * 0.56, -h / 2 - 0.05, dark); ring(R * 0.56, -h / 2, dark);
  for (let i = 0; i <= rows; i++) { const t = i / rows, a = Math.sin(PI * (0.16 + 0.68 * t)), k = (0.42 + 0.58 * Math.sin(PI * t) ** 0.8) * (i % 2 ? 1 : 0.8); ring(R * a + 0.012 * (i % 2), (t - 0.5) * h, [k, k * (0.8 + 0.2 * k), k * (0.62 + 0.38 * k)]); }
  ring(R * 0.56, h / 2, dark); ring(R * 0.56, h / 2 + 0.05, dark); ring(0.001, h / 2 + 0.05, dark);
  for (let j = 1; j < P.length / 3 / (n + 1); j++) for (let k = 0; k < n; k++) { const a = (j - 1) * (n + 1) + k, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

const ball = (w = 8, h = 6) => new THREE.SphereGeometry(1, w, h), BALL = ball(7, 5), SMALL = ball(6, 4), STICK = new THREE.CylinderGeometry(0.012, 0.012, 1, 4), TUB = new THREE.CylinderGeometry(1, 0.88, 1, 14), VANE = new THREE.ConeGeometry(0.5, 1, 3), EAR = new THREE.ConeGeometry(0.5, 1, 4);
const TOP = 1.06, pick = (a, r) => a[Math.floor(r() * a.length)];
const TRADES = [
  // apples in red sugar, on their sticks, in two rows one above the other
  (K, put, r) => { for (let j = 0; j < 2; j++) { const a = put(0.5, 0.75 + 0.45 * j); K.add(box(2.5, 0.1, 0.3, 0.03), 0xe8d8b8, PAINT, a.x, TOP + 0.1 + 0.2 * j, a.z, { ry: a.ry + PI / 2 }); for (let k = 0; k < 8; k++) { const q = put(0.12 + 0.76 * k / 7, 0.75 + 0.45 * j), y = TOP + 0.44 + 0.2 * j; K.add(STICK, 0xf0e2c4, PAINT, q.x, y - 0.16, q.z, { sy: 0.34 }); K.add(BALL, k % 4 === 3 ? 0xe88a28 : 0xd8241c, PAINT, q.x, y + 0.08, q.z, { s: 0.13 }); } } },
  // masks on a board at the back
  (K, put, r) => { const b = put(0.5, 2.3); K.add(box(2.9, 1.45, 0.06, 0.02), 0x7a4a34, PAINT, b.x, 1.72, b.z, { ry: b.ry + PI / 2 }); for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) { const q = put(0.1 + 0.8 * k / 5, 2.18), y = 1.42 + 0.62 * j, c = pick([0xfaf4ea, 0xf6b8c4, 0xf4cc48, 0xe85a48, 0x86c4d8, 0xfaf4ea], r); K.add(BALL, c, PAINT, q.x, y, q.z, { sx: 0.09, sy: 0.23, sz: 0.19, ry: q.ry }); for (const e of [-1, 1]) { const w = put(0.1 + 0.8 * k / 5 + e * 0.036, 2.18); K.add(EAR, c, PAINT, w.x, y + 0.24, w.z, { sx: 0.12, sy: 0.2, sz: 0.12 }); } } },
  // water balloons in a blue tub
  (K, put, r) => { for (const u of [0.28, 0.72]) { const q = put(u, 0.95); K.add(TUB, 0x3a86c8, PAINT, q.x, TOP + 0.12, q.z, { sx: 0.52, sy: 0.24, sz: 0.52 }); for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 0.4 * Math.sqrt((k + 0.5) / 11); K.add(SMALL, pick([0xf05a7c, 0xf4c838, 0x5cc0e0, 0x8ad06a, 0xf6f0ff, 0xb070d8], r), PAINT, q.x + d * Math.cos(a), TOP + 0.29, q.z + d * Math.sin(a), { s: 0.11 }); } } },
  // spun sugar in bags, hung in two rows under the roof
  (K, put, r) => { for (let j = 0; j < 2; j++) { const a = put(0.5, 1.1 + 0.8 * j), y = 2.66 - 0.3 * j; K.add(box(2.9, 0.04, 0.04, 0.01), 0x9aa0a8, METAL, a.x, y + 0.36, a.z, { ry: a.ry + PI / 2 }); for (let k = 0; k < 6; k++) { const q = put(0.1 + 0.8 * k / 5, 1.1 + 0.8 * j); K.add(BALL, pick([0xfbd0dc, 0xfaf4f0, 0xc8e4f4, 0xfae8a8], r), PAINT, q.x, y, q.z, { sx: 0.12, sy: 0.33, sz: 0.2, ry: q.ry }); } } },
  // pinwheels, stuck in a bundle of straw
  (K, put, r) => { const b = put(0.5, 1.0); K.add(box(2.6, 0.24, 0.3, 0.08), 0xc8a45c, PAINT, b.x, TOP + 0.12, b.z, { ry: b.ry + PI / 2 }); for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) { const q = put(0.1 + 0.8 * (k + 0.3 * j) / 5.3, 0.9 + 0.2 * j), f = put(0.1 + 0.8 * (k + 0.3 * j) / 5.3, 0.84 + 0.2 * j), y = TOP + 0.62 + 0.36 * j, c = pick([0xe8402c, 0xf4c030, 0x3c9ccc, 0xf07aa8, 0x6cb850], r), t0 = r() * 2; K.add(STICK, 0xf0e2c4, PAINT, q.x, y - 0.3, q.z, { sy: 0.7 }); for (let v = 0; v < 4; v++) { const a = t0 + v * PI / 2, dx = Math.cos(a) * 0.11; K.add(VANE, v % 2 ? c : 0xfaf4ea, PAINT, f.x + dx * Math.cos(q.ry + PI / 2), y + Math.sin(a) * 0.11, f.z - dx * Math.sin(q.ry + PI / 2), { sx: 0.17, sy: 0.22, sz: 0.03, ry: q.ry + PI / 2, rz: a - PI / 2 }); } } },
  // something hot off the iron plate, in paper trays
  (K, put, r) => { const b = put(0.5, 1.15); K.add(box(2.4, 0.12, 0.55, 0.03), 0x24242a, METAL, b.x, TOP + 0.1, b.z, { ry: b.ry + PI / 2 }); for (let k = 0; k < 12; k++) for (let j = 0; j < 2; j++) { const q = put(0.12 + 0.76 * k / 11, 1.02 + 0.24 * j); K.add(SMALL, 0xc8782c, PAINT, q.x, TOP + 0.2, q.z, { s: 0.085 }); } for (let k = 0; k < 4; k++) { const q = put(0.16 + 0.68 * k / 3, 0.62); K.add(box(0.42, 0.1, 0.28, 0.02), 0xf6ecd4, PAINT, q.x, TOP + 0.05, q.z, { ry: q.ry + PI / 2 }); for (const e of [-0.03, 0, 0.03]) { const w = put(0.16 + 0.68 * k / 3 + e, 0.62); K.add(SMALL, 0xb8641e, PAINT, w.x, TOP + 0.13, w.z, { s: 0.075 }); } } },
];
export const goods = (K, no, put, r) => TRADES[no % TRADES.length](K, put, r);
