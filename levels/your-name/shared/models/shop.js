// The little shop that stands free in the hall of a station, and the flower stall beside it. Everything in metres as in life; whoever puts it up makes it 1.8 times
// as big (places/size.js LIFE). What is printed, stacked or lit comes from places/tex/kiosk.webp (tex/src/kiosk.cjs). Shop, papers, magazines and drinks are made up.
//
//   shop(b)            4.5 wide, 2.2 deep, 2.85 high, its front toward +z. From the left: the drinks behind glass; the counter, with rice balls on it and the papers in front; magazines
//   KEEPER             where one stands behind the counter: [x, z]
//   stall(b)           1.9 wide, 1.3 deep: buckets full of flowers on three steps under a striped awning, in front of each a card with the price
//   vase(b)            a great jar on a low black stand, as stations put up in spring; returns the boughs of cherry that stand in it: [[seed, turn, slope, reach, height], ...] for cherryBough (cherry.js)
// b: a Goods, that is a Board (gates.js) with one more list of prints; b.mesh(L, name, { glow, shadow }) makes the meshes, lit by the hall (places/indoor.js)
import * as THREE from 'three';
import { box, lathe, once, rng, GLAZE, WOOD, CLOTH, PAPER, LEAF, PAINT as FLAT } from './core.js';
import { Board, lamp, plate } from './gates.js';
import { Pics } from './study.js';

const { PI, sin, cos } = Math, TAU = PI * 2, slim = (w, h, d) => new THREE.BoxGeometry(w, h, d), NO = { v: 0 };
const sheet = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL('../places/tex/kiosk.webp', import.meta.url).href; });
const BAND = [0, 0, 640, 72], SUN = [0, 0, 110, 72], GREEN = [640, 0, 384, 72], DRINKS = [448, 72, 224, 296], SHELF = [672, 72, 352, 184], WHITE = [300, 400, 200, 60];
const MAG = (i) => [i % 7 * 64, 72 + Math.floor(i % 14 / 7) * 92, 64, 92], NEWS = (i) => [i % 4 * 64, 256, 64, 112], SNACK = (j) => [256, 256 + j * 56, 192, 56], PRICE = (i) => [672 + i % 5 * 70, 256, 70, 56], BILL = (i) => [i * 112, 368, 112, 144];

export class Goods extends Board {
  constructor(seed = 1) { super(seed); this.ks = new Pics(1024, 512); }
  goods(...a) { return this.print(this.ks, ...a); }
  mesh(L, name, { goods = 0.66, ...o } = {}) { const g = super.mesh(L, name, o); if (this.ks.I.length) { const m = lamp('kiosk', sheet, goods), q = new THREE.Mesh(this.ks.geo(), m); if (L) L.lit(m); q.name = name + ', printed'; q.receiveShadow = true; g.add(q); } return g; }
}

const STEEL = 0xc3c9ce, DARK = 0x343b44, CREAM = 0xf3ead8, ORANGE = 0xe8953a, OAK = 0xb58452, PALE = 0xe8e9e4;
export const KEEPER = [-0.25, 0.15];
export function shop(b) {
  const r = rng(31), W = 4.5, D = 2.2, A = -1.13, B = 0.97, H = 2.24;                                                   // (A, B: where the counter begins and ends)
  b.add(slim(W, 0.10, D), DARK, FLAT, 0, 0.05, 0, NO); b.add(slim(W, 0.07, D), PALE, FLAT, 0, H + 0.03, 0, NO); b.add(box(W + 0.04, 0.10, D + 0.02, 0.02), CREAM, FLAT, 0, 2.80, -0.05, NO);
  // the drinks: a cabinet with a lit door of glass
  b.at((A - W / 2) / 2, 0, 0, {}, () => { const w = W / 2 + A; b.add(box(w, H - 0.10, D - 0.06, 0.02), PALE, GLAZE, 0, 0.10 + (H - 0.10) / 2, -0.03, NO); b.add(box(w - 0.06, 1.52, 0.05, 0.015), DARK, GLAZE, 0, 1.27, D / 2 - 0.05, NO); b.goods(0, 1.27, D / 2 - 0.022, w - 0.16, 1.36, DRINKS); b.add(box(0.035, 0.80, 0.045, 0.012), STEEL, GLAZE, w / 2 - 0.10, 1.25, D / 2 + 0.01, NO); b.add(slim(w - 0.06, 0.13, 0.02), ORANGE, FLAT, 0, 2.13, D / 2 - 0.045, NO);
    b.add(slim(w - 0.10, 0.28, 0.02), 0x555d66, FLAT, 0, 0.29, D / 2 - 0.05, NO); for (let i = 0; i < 5; i++) b.add(slim(w - 0.16, 0.012, 0.03), 0x2a3038, FLAT, 0, 0.19 + i * 0.05, D / 2 - 0.045, NO); });
  // the counter; behind it, well lit, the shelves
  const w = B - A, X = (A + B) / 2; b.at(X, 0, 0, {}, () => {
    b.add(slim(w, H - 0.1, 0.06), CREAM, FLAT, 0, H / 2 + 0.05, -D / 2 + 0.04, NO); b.goods(0, 1.62, -D / 2 + 0.075, w - 0.02, 1.10, SHELF); b.add(slim(w, 0.40, 0.34), OAK, WOOD, 0, 0.86, -D / 2 + 0.22); for (const s of [-1, 1]) b.goods(s * 0.5, H - 0.012, -0.10, 0.80, 0.20, WHITE, { rx: PI / 2 });
    b.add(slim(w, 0.92, 0.06), OAK, WOOD, 0, 0.56, D / 2 - 0.16); b.add(box(w + 0.02, 0.055, 0.66, 0.015), CREAM, GLAZE, 0, 1.04, D / 2 - 0.26, NO);
    // six papers in a rack before it, one in front of a thick pile
    b.at(0, 0.50, D / 2 + 0.02, { rx: -0.16 }, () => { b.add(slim(w - 0.06, 0.66, 0.02), 0x7c5a3c, WOOD, 0, -0.02, -0.05); for (const y of [-0.30, 0.02]) b.add(box(w - 0.04, 0.035, 0.03, 0.01), STEEL, GLAZE, 0, y, 0.075, NO); for (const s of [-1, 1]) b.add(slim(0.03, 0.70, 0.14), STEEL, GLAZE, s * (w / 2 - 0.02), -0.02, 0, NO); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.335; b.add(box(0.30, 0.52, 0.05 + 0.03 * r(), 0.01), 0xeeeae0, PAPER, x, 0, 0); b.goods(x, 0, 0.045, 0.295, 0.515, NEWS(i * 3 + 1), { rz: (r() - 0.5) * 0.03 }); } });
    // rice balls and sandwiches in a slanting tray; sweets; the till
    b.at(-0.56, 1.07, D / 2 - 0.26, {}, () => { b.add(plate([[-0.29, 0], [0.29, 0], [0.29, 0.05], [-0.29, 0.34]], 0.90), 0xf5efe2, GLAZE, 0, 0, 0, { ry: -PI / 2, v: 0 }); for (const [j, z, y] of [[0, -0.14, 0.275], [1, 0.14, 0.135]]) b.goods(0, y, z, 0.86, 0.29, SNACK(j), { rx: -1.108 }); });
    for (let j = 0; j < 3; j++) { b.add(slim(0.50, 0.06 + j * 0.07, 0.12), 0xdcd6ca, FLAT, 0.20, 1.10 + j * 0.035, D / 2 - 0.10 - j * 0.12, NO); for (let i = 0; i < 6; i++) b.add(box(0.07, 0.10 + 0.03 * r(), 0.05, 0.008), [0xe2483c, 0xf2c53d, 0x3f9a62, 0xe88aa4, 0x4a86c4, 0xf4efe4, 0x8a5ab0][Math.floor(r() * 7)], GLAZE, 0.20 + (i - 2.5) * 0.081, 1.19 + j * 0.07, D / 2 - 0.10 - j * 0.12, NO); }
    b.add(box(0.38, 0.13, 0.36, 0.02), DARK, GLAZE, 0.76, 1.135, D / 2 - 0.30, NO); b.add(box(0.34, 0.24, 0.03, 0.01), 0x20262e, GLAZE, 0.76, 1.33, D / 2 - 0.34, { rx: -0.35, v: 0 }); b.add(slim(0.28, 0.18, 0.004), 0x9fd0e6, GLAZE, 0.76, 1.334, D / 2 - 0.322, { rx: -0.35, v: 0 }); b.add(box(0.20, 0.02, 0.15, 0.008), 0x3a6ea5, GLAZE, 0.50, 1.075, D / 2 - 0.02, NO);
    // packs that hang from the edge of the roof in strips
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.29; for (let j = 0; j < 3; j++) b.add(box(0.13, 0.105, 0.03, 0.01), [0xf0b93a, 0xe25a48, 0x58a06c, 0xf3ecdd, 0xe58ea8, 0x5b8fd0][(i * 2 + j) % 6], GLAZE, x, 2.14 - j * 0.115, D / 2 - 0.10, { ry: (r() - 0.5) * 0.5, v: 0 }); } });
  // the magazines: four rows, one above and behind the other
  b.at((B + W / 2) / 2, 0, 0, {}, () => { const w = W / 2 - B; b.add(slim(w, H - 0.1, 1.42), 0xd8c39c, WOOD, 0, H / 2 + 0.05, -0.36); for (const s of [-1, 1]) b.add(plate([[-1.06, 0.1], [1.10, 0.1], [1.10, 0.42], [0.55, H], [-1.06, H]], 0.035), OAK, WOOD, s * (w / 2 - 0.02), 0, 0, { ry: -PI / 2, v: 0 });
    for (let k = 0; k < 4; k++) b.at(0, 0.44 + k * 0.42, 0.97 - k * 0.135, { rx: -0.34 }, () => { b.add(slim(w - 0.08, 0.36, 0.05), 0xc9ad80, WOOD, 0, -0.01, -0.035); b.add(box(w - 0.08, 0.05, 0.035, 0.01), OAK, WOOD, 0, -0.165, 0.045); for (let i = 0; i < 6; i++) { const n = (k * 5 + i * 3 + (i > 3 ? 1 : 0)) % 14; b.goods((i - 2.5) * 0.198, 0.005, 0.004 + 0.012 * r(), 0.192, 0.276, MAG(n), { rz: (r() - 0.5) * 0.05 }); } }); });
  // the band all round: in front the name, on both sides the sun; under it a lamp over the goods
  b.add(box(W + 0.20, 0.58, 0.16, 0.02), ORANGE, GLAZE, 0, 2.545, D / 2 + 0.13, NO); b.goods(0, 2.545, D / 2 + 0.214, W + 0.14, 0.522, BAND); for (const s of [-1, 1]) { b.add(box(0.12, 0.58, D + 0.10, 0.02), ORANGE, GLAZE, s * (W / 2 + 0.05), 2.545, 0, NO); b.goods(s * (W / 2 + 0.114), 2.545, 0.55, 0.797, 0.522, SUN, { ry: s * PI / 2 }); }
  b.add(slim(W, 0.03, 0.30), 0xf4f1ea, FLAT, 0, H - 0.005, D / 2 + 0.05, NO); b.goods(0, H - 0.022, D / 2 + 0.05, W - 0.2, 0.10, WHITE, { rx: PI / 2 });
  for (const s of [-1, 1]) for (const [i, z] of [[0, 0.42], [1, -0.36]]) b.at(s * (W / 2 + 0.005), 1.42, z, { ry: s * PI / 2 }, () => { b.add(box(0.66, 0.83, 0.05, 0.01), STEEL, GLAZE, 0, 0, 0.012, NO); b.goods(0, 0, 0.040, 0.60, 0.771, BILL(i)); });
  return b;
}

// ---------------------------------------------------------------- the flowers. A bucket holds one kind: how high they stand, how wide they fall apart, how many, what one bloom is
const cup = () => lathe([[0, 0], [0.026, 0.008], [0.033, 0.034], [0.025, 0.064], [0.014, 0.072], [0, 0.060]], 6), disc = () => lathe([[0, -0.012], [0.054, 0.002], [0.050, 0.010], [0.018, 0.016], [0, 0.010]], 9), dot = () => once('shop bloom', () => new THREE.IcosahedronGeometry(1, 0));
const TULIP = (...c) => ({ c, high: 0.34, wide: 0.13, n: 13, leaf: 0x5f9a4e, bloom: (k, x, y, z, o, q) => k.add(cup(), q, GLAZE, x, y - 0.01, z, { ...o, v: 0.12 }) });
const PEA = (...c) => ({ c, high: 0.40, wide: 0.15, n: 15, leaf: 0x7fae6c, bloom: (k, x, y, z, o, q) => { for (let i = 0; i < 3; i++) k.add(dot(), q, GLAZE, x + (i - 1) * 0.008, y - i * 0.045, z + (i % 2) * 0.022, { sx: 0.034 - i * 0.004, sy: 0.026, sz: 0.026, ry: i * 1.9 + o.ry, v: 0.16 }); } });
const RAPE = () => ({ c: [0xf2cf22, 0xf7dc4a], high: 0.42, wide: 0.13, n: 14, leaf: 0x6fa03e, bloom: (k, x, y, z, o, q) => { for (let i = 0; i < 5; i++) { const a = i * 2.4 + o.ry; k.add(dot(), q, GLAZE, x + cos(a) * 0.022, y - i * 0.012, z + sin(a) * 0.022, { sx: 0.017, sy: 0.015, sz: 0.017, v: 0.16 }); } } });
const DAISY = (...c) => ({ c, high: 0.36, wide: 0.14, n: 12, leaf: 0x5b9150, bloom: (k, x, y, z, o, q) => { k.add(disc(), q, GLAZE, x, y, z, { ...o, rx: o.rx + 0.45, v: 0.12 }); k.add(dot(), 0x5a3a1c, GLAZE, x, y + 0.012, z + 0.006, { sx: 0.013, sy: 0.009, sz: 0.013, v: 0 }); } });
const MIST = () => ({ c: [0xffffff, 0xf3f0ff], high: 0.38, wide: 0.17, n: 34, leaf: 0x8fb58a, bloom: (k, x, y, z, o, q) => k.add(dot(), q, GLAZE, x, y - 0.05 * Math.abs(o.rx), z, { sx: 0.012, sy: 0.012, sz: 0.012, v: 0.06 }) });
function bucket(b, F, r, tall = 0.30) {
  b.add(lathe([[0, 0], [0.108, 0], [0.112, 0.012], [0.146, tall - 0.02], [0.156, tall - 0.012], [0.156, tall], [0.146, tall], [0.140, tall - 0.05], [0, tall - 0.05]], 14), 0xb9c4c8, GLAZE, 0, 0, 0, { v: 0.05 }); b.add(once('bucket band', () => new THREE.CylinderGeometry(0.134, 0.130, 0.018, 14, 1, true)), 0x93a2a8, GLAZE, 0, tall * 0.62, 0, NO);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + r() * 0.5, h = F.high * (0.62 + 0.3 * r()), t = 0.30 + 0.35 * r(); b.add(once('shop leaf', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.018, 0, 0, 0.018, 0, 0, -0.024, 0.5, 0.05, 0.024, 0.5, 0.05, 0, 1, 0.22], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 1, 0, 2, 1, 2, 3, 3, 2, 4]); g.computeVertexNormals(); return g; }), F.leaf, LEAF, sin(a) * 0.07, tall - 0.06, cos(a) * 0.07, { ry: a, rx: t * 0.5, sx: 1.3, sy: h, sz: h, v: 0.2 }); }
  for (let i = 0; i < F.n; i++) { const a = i * 2.399 + r() * 0.4, q = Math.sqrt((i + 0.5) / F.n), R = F.wide * (0.25 + 0.95 * q), y = tall + F.high * (1 - 0.34 * q * q) * (0.86 + 0.22 * r()), c = F.c[Math.floor(r() * F.c.length)]; F.bloom(b.k, sin(a) * R, y - 0.04, cos(a) * R, { ry: a, rx: q * 0.7 }, c); }
}
export function stall(b) {
  const r = rng(77), W = 1.9, D = 1.3, KINDS = [[TULIP(0xe2413a, 0xe9574a), TULIP(0xf6cf3a, 0xf9dc62), PEA(0xe9a0c4, 0xf2bdd6), RAPE(), TULIP(0xf08fa8, 0xf6b3c2)], [PEA(0xb79ae0, 0xcdb6ec), MIST(), DAISY(0xf08a3a, 0xf4a860), TULIP(0xf7f0e4, 0xfffaf0), DAISY(0xe85a6a, 0xf08c96)], [RAPE(), PEA(0xfdf6f2, 0xf6d6e0), TULIP(0x9a4ab0, 0xb36ac8), MIST(), PEA(0xf2a0a0, 0xf8c4bc)]], CARD = [0, 0, 1, 2, 0, 1, 4, 3, 0, 3, 2, 1, 0, 4, 1];
  for (let k = 0; k < 3; k++) { const y = 0.10 + k * 0.27, z = 0.42 - k * 0.42; b.add(slim(W, 0.045, 0.42), OAK, WOOD, 0, y - 0.022, z); b.add(slim(W - 0.06, y - 0.04, 0.03), 0x8a643e, WOOD, 0, (y - 0.04) / 2, z + 0.18); for (const s of [-1, 1]) b.add(slim(0.05, y - 0.02, 0.38), 0x8a643e, WOOD, s * (W / 2 - 0.04), (y - 0.02) / 2, z);
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.372 + (r() - 0.5) * 0.02; b.at(x, y, z + (r() - 0.5) * 0.03, { ry: r() * 6 }, () => bucket(b, KINDS[k][i], r)); b.goods(x + 0.05, y + 0.235, z + 0.172, 0.165, 0.132, PRICE(CARD[k * 5 + i]), { rx: -0.14, rz: (r() - 0.5) * 0.12 }); } }
  // four posts, a board with the name, an awning in green and white
  b.add(slim(W, 1.3, 0.04), 0xeee7d6, FLAT, 0, 1.50, -D / 2 + 0.02, NO); for (const s of [-1, 1]) { b.add(slim(0.045, 2.05, 0.045), 0xf0ece0, FLAT, s * (W / 2 + 0.03), 1.025, D / 2 - 0.05, NO); b.add(slim(0.045, 2.40, 0.045), 0xf0ece0, FLAT, s * (W / 2 + 0.03), 1.20, -D / 2 + 0.02, NO); }
  const N = 10, u = (W + 0.24) / N, L = Math.hypot(D + 0.14, 0.40), t = Math.atan2(0.40, D + 0.14); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * u, c = i % 2 ? 0xf6f3e6 : 0x3f8a68; b.add(slim(u, 0.014, L), c, CLOTH, x, 2.24, 0.07, { rx: t, v: 0 }); b.add(once('stall scallop', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, -0.5); s.absarc(0, -0.5, 0.5, 0, -PI, true); s.closePath(); return new THREE.ShapeGeometry(s, 6); }), c, CLOTH, x, 2.045, D / 2 + 0.145, { sx: u, sy: 0.17, sz: 1, v: 0 }); }
  b.add(box(W + 0.08, 0.40, 0.07, 0.015), 0x3f8a68, GLAZE, 0, 2.62, -D / 2 + 0.06, NO); b.goods(0, 2.62, -D / 2 + 0.099, W + 0.02, 0.36, GREEN);
  // bunches ready to take away, wrapped in paper, in a basket before the steps
  b.at(-W / 2 - 0.02, 0, D / 2 + 0.24, { ry: 0.3 }, () => { b.add(lathe([[0, 0], [0.17, 0], [0.20, 0.26], [0.215, 0.27], [0.215, 0.29], [0.19, 0.29], [0.17, 0.05], [0, 0.05]], 14), 0xb98d58, WOOD, 0, 0, 0, NO); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, x = cos(a) * 0.08, z = sin(a) * 0.08; b.at(x, 0.12, z, { rz: -cos(a) * 0.24, rx: sin(a) * 0.24 }, () => { b.add(lathe([[0.02, 0], [0.03, 0.02], [0.115, 0.36], [0.105, 0.36], [0.02, 0.05]], 9), [0xf4e2c8, 0xdfe8f0, 0xf6d3da, 0xe6eed8][i], PAPER, 0, 0, 0, NO); for (let j = 0; j < 7; j++) { const c = j * 2.4, q = 0.075 * Math.sqrt(j / 7); b.add(dot(), [[0xe2413a, 0xffffff], [0xf6cf3a, 0xf08a3a], [0xe9a0c4, 0xb79ae0], [0xf7f0e4, 0xf08fa8]][i][j % 2], GLAZE, cos(c) * q, 0.375 - q * 0.3, sin(c) * q, { sx: 0.034, sy: 0.030, sz: 0.034, v: 0.1 }); } }); } });
  return b;
}

// ---------------------------------------------------------------- the great jar with boughs of cherry, taller than anybody
export function vase(b) {
  const Y = 0.36, P = [[0.001, 0], [0.20, 0], [0.23, 0.03], [0.30, 0.16], [0.41, 0.38], [0.45, 0.58], [0.42, 0.76], [0.31, 0.92], [0.225, 1.00], [0.215, 1.06], [0.25, 1.12], [0.262, 1.14], [0.24, 1.145], [0.20, 1.09], [0.195, 1.00], [0.001, 0.98]];
  b.add(box(1.62, 0.14, 1.62, 0.02), 0x231d22, GLAZE, 0, 0.07, 0, NO); b.add(box(1.24, Y - 0.14, 1.24, 0.02), 0x2c242a, GLAZE, 0, 0.14 + (Y - 0.14) / 2, 0, NO);
  // the glaze ran down thicker from the shoulder: deep sea blue, over the foot the bare warm clay
  b.add(lathe(P, 40), 0x2f6f86, GLAZE, 0, Y, 0, { v: 0, tint: (x, y) => 0.78 + 0.42 * Math.min(1, Math.max(0, (y - 0.30) / 0.5)) + 0.10 * sin(Math.atan2(x, 0.4) * 7 + y * 9) }); b.add(lathe([[0.198, -0.002], [0.236, 0.03], [0.304, 0.155], [0.316, 0.185], [0.30, 0.19], [0.22, 0.05]], 40), 0x9a6a4c, FLAT, 0, Y, 0, NO);
  b.at(0.52, Y, 0.56, { ry: 0.0, rx: -0.42 }, () => { b.add(box(0.44, 0.19, 0.016, 0.006), PALE, FLAT, 0, 0.09, 0, NO); b.sign(0, 0.09, 0.010, 0.42, 0.168, [864, 352, 160, 64]); });
  return [[1, 0.3, -1.20, 2.3], [2, 1.7, -0.80, 2.0], [3, 2.9, -1.04, 2.5], [4, 4.2, -0.72, 1.9], [2, 5.3, -1.30, 2.6], [1, 6.1, -0.60, 1.7]].map(([n, turn, slope, reach]) => [n, turn, slope, reach, Y + 0.95]);
}
