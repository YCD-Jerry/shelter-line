// What stands and hangs in the big hall of a station: the gates, the moving stairs, ticket machines under the map with the fares, posters on the piers, boards,
// the board with the next trains, a clock. Everything in metres as in life; whoever puts it up makes it 1.8 times as big (places/size.js LIFE).
// The gates and the stairs are drawn after the film: a thin steel fin with a dark cap that bends upward, green ends, a pad of brown leather in the side;
// blue handrails over two lines of bright steel. What is written comes from places/tex/hall_ads.webp and hall_signs.webp (tex/src/hall.cjs). No railway's mark anywhere.
//
//   gate(b)                        one gate, x across the way through, z along it; its hall end at +z. b: a Board (below). Two of them stand PITCH apart
//   flap()                         the pad that swings: its hinge at x = 0, it reaches along +x when it shuts the way
//   stairs(b, n, { up, w })        n moving stairs side by side, x across, rising along +z from (0, 0, 0): RUN far, `up` high. Gives { at(t) -> [y, z], step }: where one stands after the part t (0..1) of the ride
//   cloths(b, [[x, y, z, i], ...], w)   long cloths before a wall, 1 : 3, hung from a rod: spring begins, have a good day, a new day (hall_spring.webp)
//   machines(b, n), clock(b), hang(b, i, w, h), departures(b), poster(b, i, x, y, z, w, ry), fascia(b, w)
// A Board is a Kit (b.k) with a second list for what is printed (b.ad, b.sg): b.mesh(L, name) makes the meshes, lit by the hall (places/indoor.js)
import * as THREE from 'three';
import { Kit, craft, box, rboxLite, lathe, once, canvasTex, GLAZE, CLOTH, PAINT as FLAT, stuckOn } from './core.js';
import { Pics } from './study.js';
import { LOOKCFG } from 'engine/look.js';

const { PI, sin, cos, max, min, hypot } = Math, TAU = PI * 2;
const load = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL(`../places/tex/${n}.webp`, import.meta.url).href; });
const [ads, signs, spring] = await Promise.all([load('hall_ads'), load('hall_signs'), load('hall_spring')]);
// what a phone has of a picture: what is written stays sharp at three quarters, the cloths hang high
const LESS = { hall_signs: 0.75, hall_spring: 0.5 }, fit = (n, im) => { if (!im || !LESS[n] || !(LOOKCFG.phone || LOOKCFG.low)) return im; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(im.width * LESS[n]); c.height = Math.round(im.height * LESS[n]); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); return c; };
const tex = (n, im) => once('tex ' + n, () => { const t = new THREE.Texture(fit(n, im)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = !!im; t.userData.whole = n === 'hall_signs'; return t; });
// printed things that are lit from behind: glow is how much light they have of their own
export const lamp = (n, im, glow) => once(`lit ${n} ${glow}`, () => { const t = tex(n, im), m = stuckOn(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.42 })); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'hall print'; return m; });
export const adSheet = () => tex('hall_ads', ads);
export const AD = (i) => [i % 6 * 170, Math.floor(i / 6) * 240, 170, 240];
export const SIGN = { exit: [0, 0, 512, 96], chuo: [512, 0, 512, 96], sobu: [0, 96, 512, 96], gates: [512, 96, 512, 96], map: [0, 192, 512, 160], led: [512, 192, 512, 160], machine: (i) => [i % 2 * 128, 352, 128, 160], clock: [256, 352, 160, 160], desk: [416, 352, 256, 160], no: [672, 352, 64, 64], go: [736, 352, 64, 64], ic: [800, 352, 64, 64], flowers: [864, 352, 160, 64], central: [672, 416, 352, 48], tracks: [672, 464, 352, 48] };
const M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), V0 = new THREE.Vector3();
export class Board {
  constructor(seed = 1) { this.k = new Kit(seed); this.ad = new Pics(1024, 512); this.sg = new Pics(1024, 512); }
  at(x, y, z, o, f) { this.k.at(x, y, z, o, () => f(this)); return this; }
  add(...a) { this.k.add(...a); return this; }
  // a picture w by h round (x, y, z) that looks along +z, turned by o.ry, o.rx
  print(list, x, y, z, w, h, rect, o = {}) { list.add(M0.multiplyMatrices(this.k.m, M1.compose(V0.set(x, y, z), Q0.setFromEuler(E0.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), ONE)), w, h, rect, o); return this; }
  sign(...a) { return this.print(this.sg, ...a); }
  pic(...a) { return this.print(this.ad, ...a); }
  mesh(L, name, { glow = 0.62, shadow = true } = {}) { const g = new THREE.Group(); g.name = name; if (this.k.I.length) { const o = L ? L.mesh(this.k.geo(0), shadow) : craft(this.k.geo(0)); o.name = name; g.add(o); } for (const [q, n, im] of [[this.ad, 'hall_ads', ads], [this.sg, 'hall_signs', signs]]) if (q.I.length) { const m = lamp(n, im, glow), o = new THREE.Mesh(q.geo(), m); if (L) L.lit(m); o.name = name + ', printed'; o.castShadow = false; o.receiveShadow = true; g.add(o); } return g; }
}
// a flat outline [[a, b], ...] drawn out by d: a along x, b along y
export const plate = (P, d, holes = []) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
// one outline [[across, off], ...] (closed, seen along the path) led along a path of points [z, y]: a handrail, a trim, a wall that climbs
export function sweep(S, path, { ends = true } = {}) {
  const P = [], N = [], I = [], n = S.length, dirs = path.map((p, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), area = S.reduce((s, [x, y], i) => { const [u, v] = S[(i + 1) % n]; return s + x * v - u * y; }, 0) > 0 ? 1 : -1;
  for (let e = 0; e < n; e++) { const a = S[e], b = S[(e + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * area, no = -(b[0] - a[0]) / l * area, k = P.length / 3; path.forEach(([z, y], i) => { const [dz, dy] = dirs[i], nz = -dy * no, ny = dz * no; for (const q of [a, b]) { P.push(q[0], y + dz * q[1], z - dy * q[1]); N.push(nx, ny, nz); } if (i) { const c = k + i * 2, p = c - 2; area > 0 ? I.push(p, p + 1, c, p + 1, c + 1, c) : I.push(p, c, p + 1, p + 1, c, c + 1); } }); }
  if (ends) for (const [i, s] of [[0, -1], [path.length - 1, 1]]) { const [z, y] = path[i], [dz, dy] = dirs[i], k = P.length / 3, T = THREE.ShapeUtils.triangulateShape(S.map(p => new THREE.Vector2(...p)), []); for (const q of S) { P.push(q[0], y + dz * q[1], z - dy * q[1]); N.push(0, dy * s, dz * s); } for (const [a, b, c] of T) (s > 0) === (area > 0) ? I.push(k + a, k + c, k + b) : I.push(k + a, k + b, k + c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// ---------------------------------------------------------------- the gate
export const PITCH = 1.055, HINGE = { x: 0.172, y: 0.66, z: 0.60 };
const STEEL = 0xc6cacd, SIDE = 0x5d7080, GREEN = 0x4f927c, CAP = 0x56645c, LEG = 0x8695a2, DARK = 0x2b333c;
const bow = (z, l, y0, up) => y0 + up * (1 - (z / l) ** 2);
export function gate(b) {
  const L = 0.84, n = 10, arc = (l, y0, up) => Array.from({ length: n + 1 }, (_, i) => { const z = l - 2 * l * i / n; return [z, bow(z, l, y0, up)]; });
  // the fin: a steel sheet, bent upward along its top, in it a dark window
  b.at(0, 0, 0, { ry: -PI / 2 }, () => { b.add(plate([[-L, 0], [L, 0], [L, 0.97], [L - 0.05, 1.03], ...arc(L - 0.10, 1.045, 0.075), [-L + 0.05, 1.03], [-L, 0.97]], 0.055), STEEL, GLAZE, 0, 0, 0, { g: 0, v: 0 }); b.add(plate([[-L + 0.14, 0.965], [L - 0.14, 0.965], ...arc(L - 0.14, 1.018, 0.075)], 0.064), CAP, GLAZE, 0, 0, 0, { g: 0, v: 0 }); });
  for (const e of [-1, 1]) { const X = (x) => e * x, up = [[0.03, 0.42], [0.128, 0.42], [0.166, 0.465], [0.166, 0.845], [0.132, 0.925], [0.03, 0.945]].map(([x, y]) => [X(x), y]), P = e > 0 ? up : [...up].reverse(), mid = (k) => P.map(([x, y]) => [X(0.098) + (x - X(0.098)) * k, 0.68 + (y - 0.68) * k]);
    b.add(plate(P, 1.58), SIDE, GLAZE, 0, 0, 0, { g: 2, v: 0, tint: (x, y) => 0.80 + 0.34 * min(1, max(0, (y - 0.42) / 0.5)) });                                              // the long body, darker toward its foot
    for (const s of [-1, 1]) { b.add(plate(P, 0.03), STEEL, GLAZE, 0, 0, s * 0.80, { v: 0 }); b.add(plate(mid(0.90), 0.02), GREEN, GLAZE, 0, 0, s * 0.813, { v: 0 }); b.add(new THREE.BoxGeometry(0.112, 0.40, 1.34).translate(X(0.082), 0.21, 0), LEG, GLAZE, 0, 0, 0, { v: 0 }); b.add(new THREE.BoxGeometry(0.116, 0.012, 0.012), DARK, FLAT, X(0.082), 0.41, s * 0.672, { v: 0 }); b.add(new THREE.BoxGeometry(0.006, 0.36, 0.008), DARK, FLAT, X(0.082), 0.20, s * 0.674, { v: 0 }); }
    b.add(new THREE.BoxGeometry(0.006, 0.30, 0.36), DARK, FLAT, X(0.1675), HINGE.y, HINGE.z - 0.17, { v: 0 }); b.add(new THREE.BoxGeometry(0.012, 0.016, 0.38), STEEL, GLAZE, X(0.170), HINGE.y - 0.155, HINGE.z - 0.17, { v: 0 }); b.add(new THREE.BoxGeometry(0.012, 0.30, 0.014), STEEL, GLAZE, X(0.170), HINGE.y, HINGE.z + 0.016, { v: 0 }); b.add(new THREE.BoxGeometry(0.004, 0.012, 1.5), 0xbcccd2, GLAZE, X(0.168), 0.846, 0, { v: 0 });
    b.sign(X(0.150), 0.893, 0.62, 0.075, 0.17, SIGN.ic, { ry: e * PI / 2, rx: -1.15 }); }
  b.add(new THREE.BoxGeometry(0.40, 0.02, 1.72), 0x3b434b, FLAT, 0, 0.01, 0, { v: 0 }); return b;
}
// (the sign on its green end: what one may do here. `go`: a lit arrow)
export const plaque = (go, e = 1) => once(`plaque${go}${e}`, () => { const p = new Pics(1024, 512), [x, y] = go ? SIGN.go : SIGN.no; p.add(new THREE.Matrix4().makeTranslation(e * 0.098, 0.70, 0.8245), 0.098, 0.098, [x + 4, y + 4, 56, 56]); return p.geo(); });
export const flap = () => once('gate flap', () => { const k = new Kit(3); k.add(rboxLite(0.342, 0.285, 0.05, 0.016), 0x7a5c3c, CLOTH, 0.184, 0, 0, { v: 0 }); k.add(rboxLite(0.282, 0.225, 0.058, 0.02), 0x8b6a45, CLOTH, 0.184, 0, 0, { v: 0 }); k.add(new THREE.CylinderGeometry(0.014, 0.014, 0.29, 8), STEEL, GLAZE, 0, 0, 0, { v: 0 }); return k.geo(0); });

// ---------------------------------------------------------------- the moving stairs
export const LANE = 1.62, SLOPE = PI / 6, FLATS = 1.5;
const BLUE = 0x2f49a6;
export function stairs(b, n = 2, { up = 5.0, side = 0x5a5654 } = {}) {
  const RUN = up / Math.tan(SLOPE), Z0 = FLATS, Z1 = Z0 + RUN, END = Z1 + FLATS, soft = 0.9, lift = (z) => { const t = z - Z0, k = Math.tan(SLOPE), s = (v) => v <= -soft ? 0 : v >= soft ? v : (v + soft) ** 2 / (4 * soft); return k * (s(t) - s(t - RUN)); };      // (the bends at both ends are drawn out over 1.8 m)
  const line = (off, a, z) => { const P = []; for (let i = 0; i <= 44; i++) { const t = a + (z - a) * i / 44; P.push([t, lift(t) + off]); } return P; }, H = 0.98, round = (R, y, z, s) => Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8; return [z + s * R * sin(a), y - R * (1 - cos(a))]; });
  // the rail: over the top, round at both ends and a little way back underneath
  const top = line(H, -0.10, END + 0.10), R = 0.21, rail = [[0.45, H - 2 * R], ...round(R, H, -0.10, -1).reverse().slice(0, -1), ...top, ...round(R, top[44][1], END + 0.10, 1).slice(1), [END - 0.45, top[44][1] - 2 * R]], RS = [[-0.042, -0.014], [-0.030, -0.030], [0.030, -0.030], [0.042, -0.014], [0.042, 0.010], [0.026, 0.026], [-0.026, 0.026], [-0.042, 0.010]];
  const foot = (y) => [[-0.12, y], ...line(y, 0, END), [END + 0.12, up + y]];
  for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * LANE; for (const e of [-1, 1]) { const x = X + e * 0.60;
      b.add(sweep(RS, rail), BLUE, GLAZE, x, 0, 0, { g: 2, v: 0, tint: (_, y) => 1 }); b.add(sweep([[-0.014, 0.026], [0.014, 0.026], [0.010, 0.031], [-0.010, 0.031]], top), 0x8ea6e8, GLAZE, x, 0, 0, { g: 2, v: 0 });
      b.add(sweep([[-0.026, -0.075], [0.026, -0.075], [0.026, -0.034], [-0.026, -0.034]], top), STEEL, GLAZE, x, 0, 0, { g: 2, v: 0 }); b.add(sweep([[-0.012, -0.76], [0.012, -0.76], [0.012, -0.07], [-0.012, -0.07]], line(H, 0.02, END - 0.02)), side, GLAZE, x, 0, 0, { g: 2, v: 0 });                          // bright steel under the rail; the panel, dark, shining
      b.add(sweep([[-0.016, -0.125], [0.016, -0.125], [0.016, -0.108], [-0.016, -0.108]], line(H, 0, END)), 0xf2f4f4, GLAZE, x, 0, 0, { g: 2, v: 0 });
      b.add(sweep([[-0.09, 0.12], [0.09, 0.12], [0.09, 0.235], [0.03, 0.265], [-0.03, 0.265], [-0.09, 0.235]], foot(0)), 0xb9bec2, GLAZE, x, 0, 0, { g: 2, v: 0 }); }
    for (const [z, y] of [[-0.35, 0], [END + 0.35, up]]) b.add(new THREE.BoxGeometry(1.02, 0.02, 1.5), 0x9aa0a4, GLAZE, X, y + 0.012, z, { v: 0 }); }
  // what carries it: two sides, shut, down to the floor, of brushed steel: darker toward the foot, a joint every 1.2 m
  const w = n * LANE / 2 - 0.10; for (const e of [-1, 1]) { const g = new THREE.BufferGeometry(), P = [], N = [], U = [], I = [], nz = 40, ny = 6; for (let i = 0; i <= nz; i++) for (let j = 0; j <= ny; j++) { const z = END * i / nz; P.push(0, (lift(z) + 0.13) * j / ny, z); N.push(e, 0, 0); U.push(i / nz, j / ny); } for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; e > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); b.add(g, 0xa9a5a2, GLAZE, e * w, 0, 0, { g: 0, v: 0, tint: (x, y, z) => 0.52 + 0.48 * min(1, max(0, y) / 2.6) + 0.05 * sin(z * 5.2) });
    for (let z = Z0 + 1.2; z < END; z += 1.2) { const h = lift(z); if (h > 0.4) b.add(new THREE.BoxGeometry(0.010, h, 0.008), 0x4a4c52, FLAT, e * (w + 0.003), h / 2, z, { v: 0 }); } }
  // (what the steel shows of the lamps: long soft streaks that begin bright. A picture laid over it: gleams(side))
  const gleams = (e) => { const P = [], U = [], I = [], x = e * (w + 0.008); for (let z = Z0 + 0.9, i = 0; z < END - 0.3; z += 0.62, i++) { const h = lift(z); if (h < 0.7) continue; const l = min(h - 0.12, 1.1 + 0.9 * (i * 0.618 % 1)), y1 = h - 0.05 - 0.10 * (i * 0.37 % 1) * h, a = P.length / 3, d = 0.10 + 0.07 * (i * 0.754 % 1); for (const [q, v] of [[-d, 0], [d, 0], [d, 1], [-d, 1]]) { P.push(x, y1 - l + l * v, z + q); U.push(q > 0 ? 1 : 0, v); } e > 0 ? I.push(a, a + 2, a + 1, a, a + 3, a + 2) : I.push(a, a + 1, a + 2, a, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, once('gleams in the steel', () => new THREE.MeshBasicMaterial({ map: canvasTex(32, 128, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 32, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) { const u = Math.abs(x - 15.5) / 15.5, t = 1 - y / 128, k = Math.exp(-u * u * 7) * (0.30 * sin(PI * min(1, t * 1.02)) ** 0.7 + 1.0 * Math.exp(-(((t - 0.80) / 0.07) ** 2)) * Math.exp(-u * u * 5)); c.fillStyle = `rgb(${255 * min(1, k)},${238 * min(1, k)},${212 * min(1, k)})`; c.fillRect(x, y, 1, 1); } }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }))); o.name = 'gleams in the steel'; o.renderOrder = 0.6; return o; };
  const LEN = END, at = (t) => { const z = t * LEN; return [lift(z), z]; }; return { at, LEN, END, RUN, up, lift, gleams, x: (i) => (i - (n - 1) / 2) * LANE };
}
// one step of it: ribbed, a yellow line along each edge; the front hangs down
export const step = () => once('moving step', () => { const k = new Kit(4); k.add(new THREE.BoxGeometry(1.0, 0.03, 0.40), 0x6a7078, FLAT, 0, -0.015, 0, { v: 0 }); k.add(new THREE.BoxGeometry(1.0, 0.24, 0.02), 0x4a5057, FLAT, 0, -0.13, -0.20, { v: 0 }); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(0.05, 0.004, 0.40), 0xe8c02a, FLAT, e * 0.475, 0.002, 0, { v: 0 }); k.add(new THREE.BoxGeometry(1.0, 0.004, 0.04), 0xe8c02a, FLAT, 0, 0.002, -0.18, { v: 0 }); for (let i = -4; i <= 4; i++) k.add(new THREE.BoxGeometry(0.02, 0.006, 0.38), 0x8a9198, FLAT, i * 0.1, 0.002, 0, { v: 0 }); return k.geo(0); });

// ---------------------------------------------------------------- where one buys a ticket: n machines let into a wall, over them the lines and the fares, under a lamp
export function machines(b, n = 5) {
  const w = 0.92, W = n * w + 0.5, X = (i) => (i - (n - 1) / 2) * w; b.add(new THREE.BoxGeometry(W, 2.05, 0.10), 0xdfe3df, FLAT, 0, 1.025, 0.02, { v: 0 }); b.add(new THREE.BoxGeometry(W, 0.12, 0.44), 0x8d979b, GLAZE, 0, 0.72, 0.24, { v: 0 }); b.add(new THREE.BoxGeometry(W, 0.10, 0.12), 0x5c666c, FLAT, 0, 0.05, 0.08, { v: 0 });
  for (let i = 0; i < n; i++) { b.add(box(0.80, 1.05, 0.16, 0.02), 0xc3cbcb, FLAT, X(i), 1.38, 0.10, { v: 0 }); b.sign(X(i), 1.40, 0.183, 0.76, 0.95, SIGN.machine(i === n - 1 ? 1 : 0)); b.add(new THREE.BoxGeometry(0.05, 0.62, 0.40), 0xb4bdbe, FLAT, X(i) + w / 2, 0.98, 0.26, { v: 0 }); }
  b.add(box(5.0, 1.62, 0.16, 0.03), 0xa9b1b3, FLAT, 0, 3.02, 0.10, { v: 0 }); b.sign(0, 3.02, 0.185, 4.86, 1.52, SIGN.map); b.add(new THREE.BoxGeometry(5.2, 0.10, 0.5), 0xeef0ee, FLAT, 0, 3.94, 0.30, { v: 0 }); return b;
}
// ---------------------------------------------------------------- posters in frames that are lit from inside; w wide, the picture's own proportions
export function poster(b, i, x, y, z, w = 1.03, o = {}) { const h = w * 240 / 170; b.at(x, y, z, o, () => { b.add(box(w + 0.12, h + 0.12, 0.07, 0.015), 0xccd1d3, GLAZE, 0, 0, 0.035, { v: 0 }); b.add(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.01), 0x30353a, FLAT, 0, 0, 0.072, { v: 0 }); b.pic(0, 0, 0.081, w, h, AD(i)); }); return b; }
// long cloths before a wall: each hangs from its rod in slow folds, another rod in its hem. g: a mesh, lit by the hall
export function cloths(L, list, w = 1.15, name = 'long cloths') { const h = w * 512 / 170, k = new Kit(44), P = [], N = [], U = [], I = []; for (const [x, y, z, i, ry = 0] of list) { const c = cos(ry), s = sin(ry), nu = 10, nv = 14, b = P.length / 3; k.at(x, y, z, { ry }, () => { k.add(new THREE.CylinderGeometry(0.022, 0.022, w + 0.16, 8).rotateZ(PI / 2), STEEL, GLAZE, 0, 0, 0.05, { v: 0 }); k.add(new THREE.CylinderGeometry(0.016, 0.016, w + 0.04, 6).rotateZ(PI / 2), STEEL, GLAZE, 0, -h, 0.05, { v: 0 }); });
    for (let q = 0; q <= nv; q++) for (let j = 0; j <= nu; j++) { const a = j / nu - 0.5, v = q / nv, f = (a, v) => 0.05 + 0.022 * sin(a * 9 + i * 2.1 + v * 1.7) * sin(PI * v) + 0.030 * sin(PI * v) ** 2, d = f(a, v), da = (f(a + 0.01, v) - d) / (0.01 * w), X = a * w; P.push(x + X * c + d * s, y - v * h, z - X * s + d * c); const l = hypot(da, 1); N.push((-da * c + s) / l, 0, (da * s + c) / l); U.push((i % 3 * 171 + (a + 0.5) * 170) / 512, 1 - v); } for (let q = 0; q < nv; q++) for (let j = 0; j < nu; j++) { const e = b + q * (nu + 1) + j; I.push(e, e + nu + 1, e + 1, e + 1, e + nu + 1, e + nu + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = lamp('hall_spring', spring, 0.22), o = new THREE.Group(), q = new THREE.Mesh(g, L ? L.lit(m) : m), rods = L ? L.mesh(k.geo(0), true) : craft(k.geo(0)); q.name = name; q.receiveShadow = true; rods.name = name + ', rods'; o.add(q, rods); o.name = name; return o; }
// a board on two rods from the ceiling, to be read from both sides; h follows from the picture
export function hang(b, rect, w, { rod = 1.6, back = rect } = {}) { const h = w * rect[3] / rect[2]; b.add(box(w + 0.10, h + 0.10, 0.20, 0.02), 0x3d434a, FLAT, 0, 0, 0, { v: 0 }); b.sign(0, 0, 0.104, w, h, rect); b.sign(0, 0, -0.104, w, h, back, { ry: PI }); for (const e of [-1, 1]) b.add(new THREE.BoxGeometry(0.05, rod, 0.05), 0xb9bfc3, FLAT, e * w * 0.36, h / 2 + rod / 2, 0, { v: 0 }); return b; }
// the band over the gates, w long: what lies behind them, by turns
export function fascia(b, w, { h = 0.62, y = 0 } = {}) { const n = max(1, Math.round(w / (h * 352 / 48))), p = w / n; b.add(box(w, h + 0.10, 0.24, 0.02), 0xe3e6e2, FLAT, 0, y, -0.12, { v: 0 }); for (let i = 0; i < n; i++) b.sign((i - (n - 1) / 2) * p, y, 0.004, min(p, h * 352 / 48), h * min(1, p / (h * 352 / 48)), i % 2 ? SIGN.tracks : SIGN.central); return b; }
// ---------------------------------------------------------------- the clock: two faces in a ring of steel, its hands apart, so that they go
export function clock(b, R = 0.75, rod = 1.6) { b.at(0, 0, 0, { rx: PI / 2 }, () => b.add(lathe([[R, -0.15], [R + 0.07, -0.13], [R + 0.09, 0], [R + 0.07, 0.13], [R, 0.15], [R - 0.02, 0.10], [R - 0.02, -0.10], [R, -0.15]], 48), 0x4a525a, GLAZE, 0, 0, 0, { v: 0 })); for (const s of [0, PI]) b.at(0, 0, 0, { ry: s }, () => { const P = b.sg, k = P.P.length / 3, [x, y, w] = SIGN.clock, m = b.k.m, N = new THREE.Vector3(0, 0, 1).transformDirection(m), n = 44; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = i === n ? 0 : R - 0.01, c = r ? cos(a) : 0, q = r ? sin(a) : 0; V0.set(c * r, q * r, 0.105).applyMatrix4(m); P.P.push(V0.x, V0.y, V0.z); P.N.push(N.x, N.y, N.z); P.U.push((x + w / 2 + c * (w / 2 - 1)) / 1024, 1 - (y + w / 2 - q * (w / 2 - 1)) / 512); } for (let i = 0; i < n; i++) P.I.push(k + n, k + i, k + (i + 1) % n); }); b.add(new THREE.CylinderGeometry(0.045, 0.045, rod, 10), 0xb9bfc3, FLAT, 0, R + rod / 2 + 0.05, 0, { v: 0 }); return b; }
export const hand = (l, w, c = 0x1d2026) => once(`hand${l},${w},${c}`, () => { const k = new Kit(1); k.add(new THREE.BoxGeometry(w, l * 1.18, 0.008).translate(0, l * 0.41, 0), c, FLAT, 0, 0, 0, { v: 0 }); return k.geo(0); });
