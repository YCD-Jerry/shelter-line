// What stands and hangs on a platform in Tokyo, in metres as in life; whoever puts it up makes it 1.8 times as big (places/size.js LIFE).
// What is written comes from places/tex/ride.webp (tex/src/ride.cjs) and places/tex/ads1.webp. Stops and lines have their names; there is no company's mark, and every drink, shop and show is made up.
//
//   A Stand is a Kit (b.k) with lists for what is printed (b.ride, b.ads); b.mesh(name) makes its meshes
//   post(b, { stop, face })      a column of steel with a lamp on both arms; stop: on that side of it the red button under its sign
//   vending(b, i)                a machine that sells drinks, its front to +z: 0 white, 1 red            bins(b)     where the empty ones go
//   notices(b, list)             a frame on two feet, its front to +z: any of 'times', 'stops', an advertisement's number
//   hang(b, rect, w)             a sign that hangs, the same on both sides (or { back })                 clock(b)    a square clock, the same on both sides
//   name(b)                      四ツ谷 on two feet, for the platform where the train goes on to the left of whoever reads it
//   bench(b, n, colour)          n seats of moulded plastic on a steel beam, as high as people sit (places/folkrig.js SEAT); they look to +z
//   mark(b, x, z, w, rect)       a sheet stuck to the floor, read from +z
//   eave(n)                      the edge of the roof one stands under, looking out from there: the edge at x = 0, over us toward +x, n bays of BAY along z. One pane in every
//                                bay lets the sun through. { seen, shade }: `shade` is never drawn itself, it only throws the roof's shadow (for a camera above the roof, which must not see it)
//   uprights(b, n)               what carries that roof, for somebody who looks along it: a row of posts a little in from its edge, one under every beam, and one beyond the track
import * as THREE from 'three';
import { Kit, craft, box, rboxLite, lathe, mesh, once, GLAZE, PAINT as FLAT, stuckOn } from './core.js';
import { Pics } from './study.js';

const { PI, max } = Math, load = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL(`../places/tex/${n}.webp`, import.meta.url).href; });
const [ride, ads] = await Promise.all([load('ride'), load('ads1')]), SHEET = { ride, ads };
export const RIDE = { name: [0, 0, 512, 192], next: [512, 0, 512, 192], track2: [0, 192, 512, 96], track1: [512, 192, 512, 96], exit: [0, 288, 512, 96], over: [512, 288, 512, 96], drinks: (i) => [i * 200, 384, 200, 320], times: [400, 384, 224, 320], stops: [624, 384, 400, 200], stop: [624, 584, 120, 120], button: [744, 584, 120, 120],
  fingers: [864, 584, 160, 60], priority: [864, 644, 160, 60], car4: [0, 704, 256, 128], kana: [256, 704, 256, 64], fire: [256, 768, 160, 64], two: [416, 768, 64, 64], clock: [512, 704, 160, 160], way: [672, 704, 160, 80], car6: [832, 704, 192, 80], change: [672, 784, 352, 80], strip: (i) => [i * 256 + 2, 866, 252, 156] };
export const POSTER = (i) => i < 4 ? [i % 2 * 512, (i >> 1) * 288, 512, 288] : [(i - 4) * 256, 576, 256, 448];             // (0..3 lie, 4..7 stand)
// printed: lit by the sun like everything else, and a little by itself. (glow: how much; what has lamps in it: 0.8)
const paper = (n, glow) => once(`ride print ${n} ${glow}`, () => { const t = once('ride tex ' + n, () => { const q = new THREE.Texture(SHEET[n]); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; q.needsUpdate = !!SHEET[n]; return q; }); return stuckOn(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.5 })); });
const M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), V0 = new THREE.Vector3(), slim = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export class Stand {
  constructor(seed = 1) { this.k = new Kit(seed); this.lists = {}; }
  at(x, y, z, o, f) { this.k.at(x, y, z, o, () => f(this)); return this; }
  add(...a) { this.k.add(...a); return this; }
  // a picture w wide round (x, y, z) that looks along +z, turned by o.ry, o.rx. o.lit: it has lamps behind it
  print(sheet, x, y, z, w, rect, { h = w * rect[3] / rect[2], lit = false, rx = 0, ry = 0, rz = 0, ...o } = {}) { (this.lists[sheet + (lit ? '!' : '')] ||= new Pics(1024, 1024)).add(M0.multiplyMatrices(this.k.m, M1.compose(V0.set(x, y, z), Q0.setFromEuler(E0.set(rx, ry, rz, 'YXZ')), ONE)), w, h, rect, o); return this; }
  mesh(name, { ao = 0.12, high = 0.3, shadow = true } = {}) { const g = new THREE.Group(); g.name = name; if (this.k.I.length) { const o = craft(this.k.geo(ao, high)); o.name = name; o.castShadow = shadow; g.add(o); } for (const n in this.lists) { const lit = n.endsWith('!'), o = new THREE.Mesh(this.lists[n].geo(), paper(lit ? n.slice(0, -1) : n, lit ? 0.80 : 0.14)); o.name = name + ', printed'; o.castShadow = false; o.receiveShadow = true; g.add(o); } return g; }
}

const CREAM = 0xe4e4dc, GREY = 0xa9b1b8, DARK = 0x3a414b, STEEL = 0xc3c9ce, CONCRETE = 0xb3aea4, NONE = { v: 0 };
// ---------------------------------------------------------------- what stands
export function post(b, { stop = 0, h = 4.3 } = {}) {
  b.add(box(0.50, 0.34, 0.50, 0.03), CONCRETE, FLAT, 0, 0.17, 0); b.add(slim(0.505, 0.07, 0.505), 0xe8b820, FLAT, 0, 0.30, 0, NONE);
  for (const s of [-1, 1]) b.add(box(0.20, h, 0.018, 0.006), CREAM, FLAT, 0, h / 2, s * 0.095, NONE); b.add(slim(0.014, h, 0.18), 0xd2d3cc, FLAT, 0, h / 2, 0, NONE); b.add(slim(0.05, h - 0.9, 0.05), GREY, FLAT, 0.055, h / 2 + 0.3, 0.02, NONE); b.add(box(0.13, 0.26, 0.09, 0.012), 0xd9dad6, FLAT, 0.07, 1.02, 0.0, NONE);          // (the flanges, the web between them, a pipe with its cable, a box with switches)
  b.add(box(0.14, 0.16, 3.3, 0.01), CREAM, FLAT, 0, h, 0, NONE); for (const s of [-1, 1]) { b.add(slim(0.05, 0.05, 0.98), CREAM, FLAT, 0, h - 0.36, s * 0.40, { rx: s * 0.80, v: 0 }); b.at(0, h - 0.13, s * 1.05, {}, () => { b.add(box(0.26, 0.09, 1.25, 0.02), 0xf0f1ec, FLAT, 0, 0, 0, NONE); b.add(slim(0.20, 0.03, 1.18), 0xfffdf2, FLAT, 0, -0.055, 0, NONE); }); b.add(box(0.17, 0.20, 0.13, 0.03), 0xd8dad8, FLAT, 0, h - 0.62, s * 0.17, { rx: s * 0.3, v: 0 }); b.add(slim(0.13, 0.13, 0.01), DARK, FLAT, 0, h - 0.635, s * 0.238, { rx: s * 0.3, v: 0 }); }
  if (stop) b.at(0, 0, stop * 0.105, { ry: stop > 0 ? 0 : PI }, () => { b.add(box(0.44, 0.44, 0.03, 0.01), STEEL, FLAT, 0, 2.10, 0.015, NONE); b.print('ride', 0, 2.10, 0.034, 0.42, RIDE.stop); b.add(box(0.30, 0.30, 0.15, 0.02), 0xf2bf1c, FLAT, 0, 1.52, 0.075, NONE); b.print('ride', 0, 1.52, 0.153, 0.28, RIDE.button); b.add(lathe([[0, 0.05], [0.028, 0.048], [0.052, 0.036], [0.064, 0.016], [0.066, 0]], 20), 0xe02a22, GLAZE, 0, 1.525, 0.153, { rx: PI / 2, v: 0 }); });
  return b;
}
export function vending(b, i = 0) {
  const body = [0xeef3f6, 0xcf3a34][i], side = [0xdfe8ee, 0xb52f2c][i], W = 1.08, H = 1.86, D = 0.76; b.add(box(W, 0.10, D - 0.06, 0.01), 0x31363d, FLAT, 0, 0.05, 0, NONE); b.add(box(W, H - 0.10, D - 0.05, 0.022), side, GLAZE, 0, 0.10 + (H - 0.10) / 2, -0.025, NONE); b.add(box(W + 0.006, H - 0.12, 0.06, 0.02), body, GLAZE, 0, 0.11 + (H - 0.12) / 2, D / 2 - 0.03, NONE);
  b.print('ride', 0, 0.12 + 0.848 + 0.005, D / 2 + 0.003, 1.06, RIDE.drinks(i), { lit: true }); b.add(box(0.46, 0.05, 0.10, 0.01), 0x20242b, FLAT, 0, 0.45, D / 2 + 0.01, NONE); b.add(slim(W * 0.9, 0.04, 0.20), 0x565d66, FLAT, 0, H + 0.02, -0.12, NONE); return b;
}
export function bins(b, n = 2) { for (let i = 0; i < n; i++) b.at(i * 0.52, 0, 0, {}, () => { b.add(box(0.48, 0.96, 0.46, 0.03), i ? 0xe8e9e4 : 0x3f8fc4, GLAZE, 0, 0.50, 0, NONE); b.add(box(0.49, 0.06, 0.47, 0.02), 0x3c434c, FLAT, 0, 0.97, 0, NONE); for (const x of [-0.11, 0.11]) { b.add(once('bin rim', () => new THREE.CylinderGeometry(0.085, 0.085, 0.02, 22).rotateX(PI / 2)), 0x59616b, FLAT, x, 0.76, 0.232, NONE); b.add(once('bin hole', () => new THREE.CylinderGeometry(0.068, 0.068, 0.024, 22).rotateX(PI / 2)), 0x14171c, FLAT, x, 0.76, 0.234, NONE); } b.add(slim(0.30, 0.09, 0.006), i ? 0x3f8fc4 : 0xf4f5f0, FLAT, 0, 0.52, 0.232, NONE); }); return b; }
export function notices(b, list) {
  const P = list.map((q) => q === 'times' ? ['ride', RIDE.times, 0.74] : q === 'stops' ? ['ride', RIDE.stops, 1.36] : ['ads', POSTER(q), q < 4 ? 1.42 : 0.62]), G = 0.10, W = P.reduce((s, p) => s + p[2] + G, G), H = 1.24, Y = 1.36;
  b.add(box(W, H, 0.09, 0.012), 0xd3d8da, FLAT, 0, Y, 0, NONE); b.add(slim(W - 0.07, H - 0.07, 0.01), 0xeef0ec, FLAT, 0, Y, 0.043, NONE); b.add(box(W + 0.10, 0.06, 0.26, 0.012), GREY, FLAT, 0, Y + H / 2 + 0.03, 0.05, NONE); for (const s of [-1, 1]) { b.add(box(0.07, Y + H / 2, 0.09, 0.01), GREY, FLAT, s * (W / 2 + 0.03), (Y + H / 2) / 2, 0, NONE); b.add(box(0.12, 0.05, 0.62, 0.012), GREY, FLAT, s * (W / 2 + 0.03), 0.025, 0, NONE); }
  let x = -W / 2 + G; for (const [sheet, rect, w] of P) { const h = Math.min(w * rect[3] / rect[2], H - 0.12); b.print(sheet, x + w / 2, Y, 0.052, w, rect, { h }); x += w + G; } return b;
}
export function name(b) {
  const W = 2.7, H = W * 192 / 512, Y = 1.62; b.add(box(W + 0.10, H + 0.10, 0.16, 0.02), 0xdfe2e0, FLAT, 0, Y, 0, NONE); for (const s of [0, PI]) b.at(0, Y, 0, { ry: s }, () => b.print('ride', 0, 0, 0.083, W, RIDE.name)); for (const s of [-1, 1]) { b.add(box(0.09, Y + H / 2 + 0.05, 0.10, 0.012), GREY, FLAT, s * (W / 2 + 0.095), (Y + H / 2 + 0.05) / 2, 0, NONE); b.add(box(0.24, 0.03, 0.30, 0.01), 0x8d959c, FLAT, s * (W / 2 + 0.095), 0.015, 0, NONE); } return b;
}
export function bench(b, n = 4, colour = 0xe0772e) {
  const u = 0.53, w = n * u; b.add(box(w, 0.07, 0.09, 0.01), GREY, FLAT, 0, 0.345, -0.02, NONE); for (const s of [-1, 1]) { b.add(box(0.07, 0.33, 0.08, 0.01), GREY, FLAT, s * (w / 2 - 0.3), 0.18, -0.02, NONE); b.add(box(0.09, 0.035, 0.52, 0.01), GREY, FLAT, s * (w / 2 - 0.3), 0.018, 0.02, NONE); }
  // (a shell of plastic: the seat runs up into the back in one sweep, its edge turned over)
  const g = once('platform seat', () => { const S = [[0.235, 0.385], [0.225, 0.412], [0.15, 0.412], [0.02, 0.400], [-0.10, 0.402], [-0.165, 0.430], [-0.200, 0.50], [-0.225, 0.62], [-0.250, 0.76], [-0.262, 0.795], [-0.285, 0.80]], P = [], I = [], m = 8, X = u * 0.47; S.forEach(([z, y], i) => { const e = Math.min(i, S.length - 1 - i) < 2 ? 0.94 : 1; for (let j = 0; j <= m; j++) { const a = j / m * 2 - 1, q = Math.pow(Math.abs(a), 4), lift = (i > 1 && i < S.length - 1 ? 0.030 : 0.0) * q; P.push(a * X * e, y + (i < 6 ? lift : 0), z + (i >= 6 ? lift : 0)); } }); for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, c = a + m + 1; I.push(a, a + 1, c, a + 1, c + 1, c); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); o.computeVertexNormals(); return o; });
  for (let i = 0; i < n; i++) b.add(g, colour, GLAZE, (i - (n - 1) / 2) * u, 0, 0, { v: 0.05 }); return b;
}
export function mark(b, x, z, w, rect, ry = 0) { b.at(x, 0.012, z, { ry }, () => b.print('ride', 0, 0, 0, w, rect, { rx: -PI / 2 })); return b; }

// ---------------------------------------------------------------- what hangs. (0, 0, 0): its middle; rod: how far up to the roof
export function hang(b, rect, w, { back = rect, rod = 0.9, lit = false, sheet = 'ride' } = {}) { const h = w * rect[3] / rect[2]; b.add(box(w + 0.07, h + 0.07, 0.17, 0.015), lit ? 0x2c323a : 0xe3e5e2, FLAT, 0, 0, 0, NONE); for (const s of [0, 1]) b.at(0, 0, 0, { ry: s * PI }, () => b.print(sheet, 0, 0, 0.088, w, s ? back : rect, { lit })); for (const e of [-1, 1]) b.add(slim(0.035, rod, 0.035), STEEL, FLAT, e * w * 0.36, h / 2 + rod / 2, 0, NONE); return b; }
export function clock(b, { rod = 0.8, w = 0.62 } = {}) { b.add(box(w + 0.07, w + 0.07, 0.20, 0.03), 0xe3e5e2, FLAT, 0, 0, 0, NONE); for (const s of [0, 1]) b.at(0, 0, 0, { ry: s * PI }, () => b.print('ride', 0, 0, 0.103, w, RIDE.clock, { lit: true })); b.add(slim(0.05, rod, 0.05), STEEL, FLAT, 0, w / 2 + rod / 2, 0, NONE); return b; }

// ---------------------------------------------------------------- the roof over whoever looks. x: 0 its edge, + over us; it falls toward its gutter behind us
export const BAY = 5, DEEP = 6.4, EDGE = 4.62, under = (x) => EDGE - 0.105 * x;
// How much sun is left on a floor under it, as a few lines of GLSL that set `lit`: the shadow map ends 30 m from the line, a platform does not. a: metres (of the world) from the roof's edge
// toward us, z: along it from its middle; size: how much larger than life it was put up. (S: how far the sun's light moves over the floor in a metre of height, along a and z)
export const EAVE_LIT = (n, size) => { const f = (v) => v.toFixed(4); return `{ float up = ${f((EDGE + 0.06) * size)}, k = 0.105, x0 = (a - S.x * up) / (1.0 - k * S.x), h = up - k * x0, z0 = z - S.y * h; vec2 r = vec2(x0, z0) / ${f(size)}; float w = 0.02 + 0.7 * max(fwidth(r.x), fwidth(r.y)), v = mod(r.y + ${f(n * BAY / 2)}, ${f(BAY)});
  float roof = smoothstep(-w, w, r.x) * smoothstep(w, -w, r.x - ${f(DEEP)}) * step(abs(r.y), ${f(n * BAY / 2)}), pane = smoothstep(-w, w, v - 1.72) * smoothstep(w, -w, v - 3.28) * smoothstep(-w, w, r.x - 0.55) * smoothstep(w, -w, r.x - 4.2);
  float bars = max(smoothstep(0.025 + w, 0.025, abs(v - 2.24)), smoothstep(0.025 + w, 0.025, abs(v - 2.76))); for (int i = 0; i < 3; i++) bars = max(bars, smoothstep(0.025 + w, 0.025, abs(r.x - vec3(1.35, 2.7, 3.75)[i]))); lit = 1.0 - roof * (1.0 - pane * (1.0 - bars)); }`; };
// The posts under that roof, one to a beam, their arms going up to it both ways; the row beyond the track is plain. On them, in turn: the stop's name written downwards, a picture in its frame, the box
// with the fire extinguisher under the number of the track. (0, 0, 0): as the roof. What is read is read along the platform, from both ends
const UP = 1.17, FAR = 5.95;
export function uprights(b, n = 20) {
  const H = under(UP) - 0.21, arm = (x0, y0, x1) => { const y1 = under(x1) - 0.22, l = Math.hypot(x1 - x0, y1 - y0); b.add(slim(0.075, l, 0.075), CREAM, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, 0, { rz: -Math.atan2(x1 - x0, y1 - y0), v: 0 }); };
  const both = (f) => { for (const s of [0, PI]) b.at(0, 0, 0, { ry: s }, f); }, down = { rz: -PI / 2 };                                   // (a plate that lies on its side in the sheet)
  for (let i = 0; i <= n; i++) { const z = (i - n / 2) * BAY;
    b.at(UP, 0, z, {}, () => { b.add(box(0.46, 0.34, 0.46, 0.03), CONCRETE, FLAT, 0, 0.17, 0); b.add(slim(0.465, 0.07, 0.465), 0xe8b820, FLAT, 0, 0.30, 0, NONE);
      for (const s of [-1, 1]) b.add(box(0.018, H, 0.20, 0.006), CREAM, FLAT, s * 0.095, H / 2, 0, NONE); b.add(slim(0.18, H, 0.014), 0xd2d3cc, FLAT, 0, H / 2, 0, NONE); b.add(slim(0.045, H - 0.4, 0.045), GREY, FLAT, 0.035, H / 2 + 0.2, 0.035, NONE); b.add(slim(0.30, 0.02, 0.30), CREAM, FLAT, 0, H, 0, NONE);
      arm(-0.10, H - 0.86, 0.34 - UP); arm(0.10, H - 0.98, 2.35 - UP);
      const k = i % 3; if (k === 0) both(() => { b.add(box(0.33, 1.23, 0.03, 0.008), 0xdfe2e0, FLAT, 0, 2.15, 0.118, NONE); b.print('ride', 0, 2.15, 0.135, 1.20, RIDE.kana, down); });
      else if (k === 1) both(() => { b.add(box(0.70, 1.16, 0.05, 0.010), 0xc9cfd2, FLAT, 0, 1.78, 0.128, NONE); b.print('ads', 0, 1.78, 0.155, 0.62, POSTER(4 + (i / 3 | 0) % 4)); });
      else { b.add(box(0.30, 0.66, 0.24, 0.02), 0xd5281f, GLAZE, 0, 0.98, -0.22, NONE); b.add(slim(0.22, 0.30, 0.004), 0x3a1a1a, FLAT, 0, 0.86, -0.342, NONE); both(() => { b.add(box(0.21, 0.51, 0.02, 0.005), 0xdfe2e0, FLAT, 0, 1.66, 0.112, NONE); b.print('ride', 0, 1.66, 0.124, 0.48, RIDE.fire, down); b.add(box(0.36, 0.36, 0.05, 0.01), 0xdfe2e0, FLAT, 0, 2.55, 0.128, NONE); b.print('ride', 0, 2.55, 0.155, 0.33, RIDE.two); }); } });
    const h = under(FAR) - 0.21 + 1.13; b.at(FAR, 0, z, {}, () => { b.add(slim(0.44, 0.40, 0.44), CONCRETE, FLAT, 0, -1.0, 0, NONE); b.add(slim(0.18, h, 0.18), CREAM, FLAT, 0, h / 2 - 1.13, 0, NONE); arm(-0.09, under(FAR) - 1.05, -0.95); });
  }
  return b;
}
export function eave(n = 20) {
  return once('platform eave ' + n, () => { const L = n * BAY, t = Math.atan(-0.105), S = DEEP / Math.cos(t), k = new Kit(3), lamps = new Kit(4), sky = new Kit(5), cast = new Kit(6), slope = (x0, x1, z0, z1, th = 0.03) => [slim((x1 - x0) / Math.cos(t), th, z1 - z0), (x0 + x1) / 2, under((x0 + x1) / 2) + 0.06, (z0 + z1) / 2, { rz: t, v: 0 }], P = [1.72, 3.28], X = [0.55, 4.2], SHEETS = 0xc2ccd6;
    for (let i = 0; i < n; i++) { const z = (i - n / 2) * BAY; for (const q of [[0, DEEP, z, z + P[0]], [0, DEEP, z + P[1], z + BAY], [0, X[0], z + P[0], z + P[1]], [X[1], DEEP, z + P[0], z + P[1]]]) { const [g, x, y, c, o] = slope(...q); k.add(g, SHEETS, FLAT, x, y, c, o); cast.add(g, 0xffffff, FLAT, x, y, c, o); }
      { const [g, x, y, c, o] = slope(X[0], X[1], z + P[0], z + P[1], 0.02); sky.add(g, 0xffffff, FLAT, x, y, c, o); for (const w of [P[0] + 0.52, P[0] + 1.04]) { const [g2, x2, y2, c2, o2] = slope(X[0], X[1], z + w - 0.025, z + w + 0.025, 0.06); k.add(g2, CREAM, FLAT, x2, y2, c2, o2); cast.add(g2, 0xffffff, FLAT, x2, y2, c2, o2); } }
      for (let j = 0; j < 20; j++) { const c = z + (j + 0.5) * 0.25; if (c > z + P[0] && c < z + P[1]) continue; k.add(slim(S, 0.035, 0.05), 0xaebac6, FLAT, DEEP / 2, under(DEEP / 2) + 0.035, c, { rz: t, v: 0 }); }                                    // the ribs of the sheet
      for (const [a, w, h] of [[0, 0.02, 0.26], [0, 0.15, 0.02]]) k.add(slim(S, h, w), CREAM, FLAT, DEEP / 2, under(DEEP / 2) - 0.10 - (w > 0.1 ? 0.13 : 0), z + a, { rz: t, v: 0 }); cast.add(slim(S, 0.26, 0.15), 0xffffff, FLAT, DEEP / 2, under(DEEP / 2) - 0.10, z, { rz: t, v: 0 });
      for (const c of [z + 1.25, z + 3.75]) { k.add(box(0.17, 0.07, 1.62, 0.012), 0xe9ebe6, FLAT, 2.0, under(2.0) - 0.36, c, NONE); lamps.add(slim(0.10, 0.035, 1.54), 0xffffff, FLAT, 2.0, under(2.0) - 0.41, c, NONE); for (const e of [-0.6, 0.6]) k.add(slim(0.02, 0.22, 0.02), STEEL, FLAT, 2.0, under(2.0) - 0.22, c + e, NONE); } if (i % 3 === 1) { k.add(box(0.22, 0.17, 0.15, 0.03), 0xe4e6e2, FLAT, 0.95, under(0.95) - 0.34, z, NONE); k.add(slim(0.16, 0.11, 0.012), DARK, FLAT, 0.95, under(0.95) - 0.34, z + 0.078, NONE); } }
    for (const x of [0.3, 1.35, 2.7, 3.75, 4.8]) { k.add(slim(0.05, 0.10, L), CREAM, FLAT, x, under(x) - 0.02, 0, NONE); cast.add(slim(0.05, 0.10, L), 0xffffff, FLAT, x, under(x) - 0.02, 0, NONE); } for (const x of [1.02, 1.12]) k.add(slim(0.035, 0.035, L), 0x7f8a95, FLAT, x, under(x) - 0.25, 0, NONE);
    for (const e of [-1, 1]) k.add(slim(S, 0.36, 0.045), 0xeceae2, FLAT, DEEP / 2, under(DEEP / 2) + 0.03, e * L / 2, { rz: t, v: 0 }); k.add(slim(0.045, 0.36, L), 0xeceae2, FLAT, -0.03, EDGE + 0.03, 0, NONE); k.add(slim(0.10, 0.03, L), 0xdadcd8, FLAT, 0.02, EDGE - 0.155, 0, NONE); k.add(new THREE.CylinderGeometry(0.055, 0.055, L, 10).rotateX(PI / 2), 0xb9c1c6, FLAT, 0.13, EDGE - 0.13, 0, NONE); cast.add(slim(0.05, 0.36, L), 0xffffff, FLAT, -0.03, EDGE + 0.03, 0, NONE);
    const g = new THREE.Group(), o = craft(k.geo(0)), l = mesh(lamps.geo(0), once('eave lamp', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.86, 1.74) })), 0, 0, 0, false), p = mesh(sky.geo(0), once('eave pane', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.80, 0.93, 1.06) })), 0, 0, 0, false), c = new THREE.Mesh(cast.geo(0), once('eave shade', () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })));
    o.castShadow = false; o.name = 'the roof over us'; l.name = 'lamps under the roof'; p.name = 'panes in the roof'; c.castShadow = true; c.name = 'shade of the roof'; g.add(o, l, p); g.name = 'the roof over us'; return { seen: g, shade: c }; });
}
