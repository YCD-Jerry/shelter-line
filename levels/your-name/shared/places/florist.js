// Cut flowers, as the florists of Tokyo put them out on the pavement: tin pails, each full of one sort.
//
//   pail(k, r, x, y, z, colour, h)     one of them, into a Kit; r: a row of random numbers, h: how long the stems are
//   flowerRack(k, r)                   two steps of boards, 7.4 m long, seventeen pails on them and four on the ground before it; looks to +z
//   bunch(k, r, x, y, z, { kind, c, h, n })     a finer one, for near by: kind 'daisy', 'rose', 'tulip' or 'spray', c: its two colours
//   flowerCart()                       a barrow on two tall wheels under a striped cloth, 3.8 m long, a dozen fine pails on it and before it; it sells toward
//                                      +z. With the sun behind it the cloth glows
// Twice life size like the people (size.js).
import * as THREE from 'three';
import { Kit, craft, box, tube, rod, cyl, lathe, ball, sheet, once, canvasTex, mesh, METAL, CLOTH, WOOD, GLAZE, PAINT as FLAT } from 'models/core.js';
import { rng, lerp, PI, TAU } from './land.js';
import { slim } from './rooftop.js';
import { canvas } from './cloth.js';

const { sin, cos } = Math;
export const pail = (k, r, x, y, z, c, h = 0.9) => { k.add(lathe([[0, 0], [0.22, 0], [0.30, 0.55], [0.32, 0.57], [0.28, 0.57], [0, 0.5]], 14), 0xb9c0c2, METAL, x, y, z); const leaf = sheet('pailleaf', 1, 3, (u, v) => [(u - 0.5) * 0.10 * Math.sin(PI * (0.08 + 0.9 * v)), v * 0.75, v * v * 0.30]); for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 0.08 + r() * 0.24; k.add(leaf, [0x4f8a44, 0x6aa355, 0x3d7438][i % 3], FLAT, x + Math.sin(a) * 0.1, y + 0.45, z + Math.cos(a) * 0.1, { ry: a, sy: h }); const f = [x + Math.sin(a) * q * 1.5, y + 0.62 + h * (0.62 + 0.35 * r()), z + Math.cos(a) * q * 1.5]; rod(k, [x, y + 0.4, z], f, 0.012, 0x5a8a48, FLAT); k.add(once('bloom', () => new THREE.IcosahedronGeometry(1, 1)), c, FLAT, ...f, { sx: 0.17, sy: 0.13, sz: 0.17, v: 0.25 }); } };
export const flowerRack = (k, r) => { for (const [y, z] of [[0.5, 0.9], [1.0, 0.1]]) { k.add(slim(7.4, 0.10, 0.8), 0x9a7350, WOOD, 0, y, z); for (const x of [-3.4, 0, 3.4]) k.add(slim(0.12, y, 0.7), 0x7d5a3e, WOOD, x, y / 2, z); } const c = [0xf2c53d, 0xe85a6a, 0xffffff, 0xf08ab0, 0x7a6cc8, 0xf08a3c, 0xd8323a, 0xf6e6a0, 0xb078c0]; for (let i = 0; i < 9; i++) pail(k, r, -3.3 + i * 0.82, i % 2 ? 0.55 : 0.55, 0.9, c[i], 0.8); for (let i = 0; i < 8; i++) pail(k, r, -2.9 + i * 0.82, 1.05, 0.1, c[(i * 4 + 2) % 9], 1.15); for (let i = 0; i < 4; i++) pail(k, r, -2.8 + i * 1.7 + r() * 0.4, 0, 1.9 + r() * 0.3, c[(i * 2 + 5) % 9], 1.0); };

// ---------------------------------------------------------------- the same for near by: heads one can tell apart
// each lies round 0, looks to +y and is about 1 wide; darker toward its middle
const petals = (n, long, wide, up, curl) => (u, v, i) => { const a = i / n * TAU, q = 0.12 + v * long, w = (u - 0.5) * wide * sin(PI * (0.12 + 0.80 * v)); return [sin(a) * q + cos(a) * w, up * v - curl * v * v, cos(a) * q - sin(a) * w]; };
const HEADS = {
  daisy: (k, c, o) => { const f = petals(11, 0.46, 0.30, 0.10, 0.12); for (let i = 0; i < 11; i++) k.add(sheet('petal d' + i, 1, 2, (u, v) => f(u, v, i)), c, FLAT, ...o.p, { ...o.t, s: o.s }); k.add(cyl(0.13, 0.15, 0.09, 8), 0x6a4a22, FLAT, ...o.p, { ...o.t, s: o.s }); },
  rose: (k, c, o) => { for (const [n, l, w, up, curl] of [[6, 0.42, 0.62, 0.34, 0.16], [5, 0.26, 0.52, 0.42, 0.05]]) { const f = petals(n, l, w, up, curl); for (let i = 0; i < n; i++) k.add(sheet(`petal r${n},${i}`, 1, 2, (u, v) => f(u, v, i + (n % 2) * 0.5)), c, FLAT, ...o.p, { ...o.t, s: o.s, tint: (x, y) => 0.70 + 0.9 * y }); } k.add(once('rosebud', () => new THREE.IcosahedronGeometry(0.17, 0).scale(1, 1.2, 1).translate(0, 0.24, 0)), c, FLAT, ...o.p, { ...o.t, s: o.s, tint: () => 0.86 }); },
  tulip: (k, c, o) => k.add(lathe([[0, 0], [0.24, 0.06], [0.33, 0.34], [0.24, 0.72], [0.15, 0.66], [0, 0.2]], 7), c, FLAT, ...o.p, { ...o.t, s: o.s * 0.9, tint: (x, y) => 0.78 + 0.5 * y }),
  spray: (k, c, o) => { for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.42 * Math.sqrt(i / 7); k.add(once('floret', () => new THREE.OctahedronGeometry(0.15, 0)), c, FLAT, o.p[0] + sin(a) * q * o.s, o.p[1] + (0.30 - q * 0.5) * o.s, o.p[2] + cos(a) * q * o.s, { s: o.s, ry: a, tint: () => 0.85 + 0.3 * (i % 3) / 2 }); } },
};
export const bunch = (k, r, x, y, z, { kind = 'daisy', c = [0xf08ab0, 0xf4a8c4], h = 1, n = 12, tin = 0xb9c0c2 } = {}) => {
  k.add(lathe([[0, 0], [0.24, 0], [0.31, 0.56], [0.335, 0.585], [0.295, 0.585], [0, 0.5]], 16), tin, METAL, x, y, z); k.add(once('pail ring', () => new THREE.TorusGeometry(0.285, 0.014, 4, 16).rotateX(PI / 2)), tin, METAL, x, y + 0.38, z);
  const leaf = sheet('long leaf', 1, 4, (u, v) => [(u - 0.5) * 0.15 * sin(PI * (0.06 + 0.92 * v)), v * 0.9 - 0.12 * v * v, 0.42 * v * v]); for (let i = 0; i < 13; i++) { const a = i * 2.4 + r(); k.add(leaf, [0x4f8a44, 0x6aa355, 0x3d7438, 0x86b05e][i % 4], FLAT, x + sin(a) * 0.10, y + 0.42, z + cos(a) * 0.10, { ry: a, s: (0.72 + 0.3 * r()) * lerp(0.8, 1, h) }); }
  for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4 * r(), q = 0.52 * Math.sqrt((i + 0.4) / n), up = 0.66 + h * (0.78 - 0.55 * q * q + 0.10 * r()), p = [x + sin(a) * q, y + up, z + cos(a) * q]; rod(k, [x + sin(a) * 0.12, y + 0.45, z + cos(a) * 0.12], p, 0.014, 0x5a8a48, FLAT); HEADS[kind](k, c[i % c.length], { p, t: { ry: a, rx: 0.25 + q * 1.15 }, s: 0.34 + 0.08 * r() }); }
};

// ---------------------------------------------------------------- the barrow
const board = () => once('florist board', () => new THREE.MeshStandardMaterial({ roughness: 0.7, map: canvasTex(512, 96, (g) => { g.fillStyle = '#2b5247'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#d9c79a'; g.lineWidth = 3; g.strokeRect(9, 9, 494, 78); g.fillStyle = '#f3ead6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 50px "Noto Serif CJK JP", "Hiragino Mincho ProN", "Yu Mincho", serif'; g.fillText('花 と 木 の 実', 256, 52, 430); }) }));
export const flowerCart = () => {
  const o = new THREE.Group(), k = new Kit(21), r = rng(5), L = 3.8, D = 1.7, y = 1.12, top = 4.75, eave = 4.05, GREEN = 0x2f5a4c, CREAM = 0xf0e4c8, OAK = 0x8a5f3c; o.name = 'flower barrow';
  // the tray, its sides painted, a step at the back of it
  k.add(box(L, 0.12, D, 0.02), OAK, WOOD, 0, y, 0); for (const e of [-1, 1]) { k.add(box(L + 0.1, 0.52, 0.07, 0.02), GREEN, FLAT, 0, y + 0.18, e * D / 2); k.add(box(L + 0.16, 0.07, 0.13, 0.02), CREAM, FLAT, 0, y + 0.46, e * D / 2); k.add(box(0.07, 0.52, D, 0.02), GREEN, FLAT, e * L / 2, y + 0.18, 0); } k.add(box(L - 0.1, 0.46, 0.66, 0.02), OAK, WOOD, 0, y + 0.28, -0.46);
  // two wheels, the shafts, a prop under their end
  for (const e of [-1, 1]) { const R = 0.80, z = e * (D / 2 + 0.17), x = 0.55; k.add(once('barrow tyre', () => new THREE.TorusGeometry(0.80, 0.055, 7, 30)), 0x3a3430, FLAT, x, R + 0.05, z); k.add(once('barrow rim', () => new THREE.TorusGeometry(0.72, 0.05, 6, 30)), CREAM, FLAT, x, R + 0.05, z); k.add(cyl(0.13, 0.13, 0.2, 12), GREEN, FLAT, x, R + 0.05, z, { rx: PI / 2 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI; rod(k, [x - cos(a) * 0.72, R + 0.05 - sin(a) * 0.72, z], [x + cos(a) * 0.72, R + 0.05 + sin(a) * 0.72, z], 0.032, CREAM, FLAT); } k.add(tube([[-L / 2 + 0.3, y - 0.1, e * 0.62], [-L / 2 - 0.6, y - 0.02, e * 0.60], [-L / 2 - 1.35, y + 0.22, e * 0.56]], 0.055, 10, 7), OAK, WOOD); rod(k, [-L / 2 - 0.35, 0, e * 0.58], [-L / 2 - 0.25, y - 0.05, e * 0.60], 0.05, OAK, WOOD); }
  rod(k, [0.55, 0.85, -D / 2 - 0.2], [0.55, 0.85, D / 2 + 0.2], 0.05, 0x3a3430); rod(k, [-L / 2 - 1.3, y + 0.21, -0.56], [-L / 2 - 1.3, y + 0.21, 0.56], 0.05, OAK, WOOD);
  // four posts, the frame of the roof
  for (const e of [-1, 1]) { for (const f of [-1, 1]) rod(k, [e * (L / 2 - 0.05), y, f * (D / 2 - 0.05)], [e * (L / 2 - 0.05), eave + 0.02, f * (D / 2 - 0.05)], 0.05, CREAM); for (const f of [-1, 1]) rod(k, [e * (L / 2 - 0.05), top - 0.05, 0], [e * (L / 2 - 0.05), eave - 0.12, f * 1.38], 0.035, CREAM); rod(k, [-L / 2, eave + 0.02 - 0.0, e * (D / 2 - 0.05)], [L / 2, eave + 0.02, e * (D / 2 - 0.05)], 0.035, CREAM); } rod(k, [-L / 2 - 0.05, top - 0.04, 0], [L / 2 + 0.05, top - 0.04, 0], 0.04, CREAM);
  // the flowers: a row on the tray, a row on the step behind it, the tall ones on the ground
  const S = [['rose', [0xd8323a, 0xe85a5a]], ['daisy', [0xffffff, 0xfaf4e4]], ['tulip', [0xf08ab0, 0xf6b0c8]], ['spray', [0x9a86d8, 0xb8a4e8]], ['daisy', [0xf08a3c, 0xf6a85a]], ['rose', [0xf6d8c0, 0xf2b8a8]], ['spray', [0xf6f2ea, 0xe8ecd8]], ['tulip', [0xd8323a, 0xe8604a]], ['daisy', [0xf08ab0, 0xe85a8a]], ['rose', [0xf4eee0, 0xf6e6c8]], ['spray', [0xf08ab0, 0xf6b8cc]], ['daisy', [0xf6e08a, 0xfaf0b8]]];
  for (let i = 0; i < 5; i++) bunch(k, r, -1.52 + i * 0.76, y + 0.06, 0.40, { kind: S[i][0], c: S[i][1], h: 0.72 + 0.12 * (i % 2) }); for (let i = 0; i < 5; i++) bunch(k, r, -1.52 + i * 0.76, y + 0.51, -0.44, { kind: S[(i + 5) % 12][0], c: S[(i + 5) % 12][1], h: 0.95 + 0.14 * ((i + 1) % 2) });
  for (const [x, z, i, h] of [[-1.75, 1.50, 10, 1.25], [-0.98, 1.62, 11, 1.05], [1.62, 1.52, 3, 1.2], [2.38, 1.35, 1, 1.0]]) bunch(k, r, x, 0, z, { kind: S[i][0], c: S[i][1], h, n: 15 });
  const body = craft(k.geo(0.14, 0.6)); body.name = 'barrow'; o.add(body);
  // the cloth: down over both sides from the ridge, a little slack, scallops along its hem
  const c = new Kit(22), n = 11, w = (L + 0.5) / n; for (let i = 0; i < n; i++) { const x = -(L + 0.5) / 2 + (i + 0.5) * w, col = i % 2 ? 0xe2788a : 0xf8efdc; for (const e of [-1, 1]) { c.add(sheet('barrow cloth' + e, 1, 6, (u, v) => [(u - 0.5) * w * e, lerp(top, eave - 0.14, v) - 0.10 * sin(PI * v), e * 1.42 * v]), col, CLOTH, x, 0, 0, { tint: () => 1 }); c.add(sheet('barrow hem' + e, 6, 1, (u, v) => [(u - 0.5) * w * e, eave - 0.14 - v * (0.20 + 0.15 * sin(PI * u)), e * 1.43]), col, CLOTH, x, 0, 0, { tint: () => 1 }); } }
  const roof = new THREE.Mesh(c.geo(0), canvas()); roof.name = 'cloth of the barrow'; roof.castShadow = true; roof.receiveShadow = false; o.add(roof);
  const face = mesh(new THREE.PlaneGeometry(2.5, 0.42), board(), -0.35, y + 0.17, D / 2 + 0.045, false); face.name = 'board of the barrow'; o.add(face); return o;
};
