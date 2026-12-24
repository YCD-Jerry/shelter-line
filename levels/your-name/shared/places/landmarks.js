// The buildings by which one knows Tokyo, built after the real ones, in real metres, each one draw. They look toward +z, their foot at 0.
//
//   import { docomo, tocho, tokyoTower, moriTower, mitsui, sompo } from 'places/landmarks.js';
//   const o = docomo({ lit: 0.7 }); o.scale.setScalar(0.6); put(o, u, s, 0, PI);
//   docomo      the stepped one with the clock beside the garden of Shinjuku: 240 m, its spire 272; the clock looks toward +z
//   tocho       the city hall: two towers on one body, 243 m, 98 wide
//   tokyoTower  333 m, orange and white        moriTower   Roppongi, 238 m, four shells round a glass core
//   mitsui      black glass, 225 m, crosses on its narrow sides      sompo   200 m, its foot swings out like a skirt
//   lit         0 by day .. 1 by night: how many windows burn (and for tokyoTower, how the lamps on it glow)
//   air         how much of the sky's haze lies over it far away (0.8, like towers() in city.js)
//   For a far skyline, where each is a finger wide, they are light enough as they are: 0.3 to 5 thousand triangles.
import * as THREE from 'three';
import { once } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';

const PI = Math.PI, { cos, sin, hypot, abs, max, min } = Math, _c = new THREE.Color();
// what a wall is made of: [width of a bay, height of a floor, part of the bay that is window, part of the floor, 1 glass or 0 a groove in the stone]
const STONE = [1, 1, 0, 0, 0], RIBS = [2.0, 300, 0.30, 1, 0], SMALL = [2.0, 4.2, 0.46, 0.40, 1], GRID = [3.0, 4.2, 0.62, 0.52, 1], PAIR = [1.6, 4.2, 0.60, 0.62, 1], LONG = [40, 4.2, 0.985, 0.56, 1], GLASS = [1.6, 4.2, 0.93, 0.80, 1], SLOT = [1.7, 12.6, 0.52, 0.80, 1];

class Block {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.F = []; this.K = []; this.at(0, 0, 0); }
  at(x, z, ry = 0) { this.x = x; this.z = z; this.c = cos(ry); this.s = sin(ry); return this; }
  // a flat piece: four corners in order, u in metres along it; the wall `f`
  quad(p, col, f = STONE, u0 = 0, lit = 0) {
    const q = p.map(([x, y, z]) => [this.x + this.c * x + this.s * z, y, this.z - this.s * x + this.c * z]), a = q[1].map((v, i) => v - q[0][i]), b = q[3].map((v, i) => v - q[0][i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], L = hypot(...n) || 1, w = hypot(...a); _c.set(col);
    for (const i of [0, 1, 2, 0, 2, 3]) { this.P.push(...q[i]); this.N.push(n[0] / L, n[1] / L, n[2] / L); this.C.push(_c.r, _c.g, _c.b); this.U.push(u0 + (i === 1 || i === 2 ? w : 0), p[i][1]); this.F.push(f[0], f[1], f[2], f[3]); this.K.push(f[4], lit); } return this;
  }
  // a box standing at x, z: w wide, d deep, from y up by h. f: its walls, all alike or [front, right, back, left]
  box(x, z, w, d, y, h, col, f = STONE, top = col) {
    const X = w / 2, Z = d / 2, E = [[-X, Z, X, Z], [X, Z, X, -Z], [X, -Z, -X, -Z], [-X, -Z, -X, Z]]; E.forEach(([a, b, c, e], i) => { const g = Array.isArray(f[0]) ? f[i] : f, l = hypot(c - a, e - b), n = max(1, Math.round(l / g[0])); this.quad([[x + a, y, z + b], [x + c, y, z + e], [x + c, y + h, z + e], [x + a, y + h, z + b]], col, g[0] < l ? [l / n, ...g.slice(1)] : [l, ...g.slice(1)]); });
    return this.quad([[x - X, y + h, z + Z], [x + X, y + h, z + Z], [x + X, y + h, z - Z], [x - X, y + h, z - Z]], top);
  }
  // a round or bent wall over a plan [[x, z], ...] (counter-clockwise from above seen from below: left to right as one looks at it)
  wall(plan, y0, y1, col, f, { close = false, top = null } = {}) { const n = plan.length, T = typeof y1 === 'function' ? y1 : () => y1; let u = 0; for (let i = 0; i < n - (close ? 0 : 1); i++) { const a = plan[i], b = plan[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]); this.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], T(...b), b[1]], [a[0], T(...a), a[1]]], col, f, u); u += l; if (top !== null) this.quad([[a[0], T(...a), a[1]], [b[0], T(...b), b[1]], [0, T(...b), 0], [0, T(...a), 0]], top); } return this; }
  // a bar from a to b, r thick
  bar(a, b, r, col, lit = 1) { const D = b.map((v, i) => v - a[i]), L = hypot(...D), h = abs(D[1]) / L > 0.95 ? [1, 0, 0] : [0, 1, 0], x = [D[1] * h[2] - D[2] * h[1], D[2] * h[0] - D[0] * h[2], D[0] * h[1] - D[1] * h[0]], lx = hypot(...x), X = x.map(v => v / lx * r), Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]].map(v => v / L), S = [[1, 1], [-1, 1], [-1, -1], [1, -1]], p = (o, [i, j]) => o.map((v, k) => v + X[k] * i + Y[k] * j); for (let i = 0; i < 4; i++) this.quad([p(a, S[i]), p(a, S[(i + 1) % 4]), p(b, S[(i + 1) % 4]), p(b, S[i])], col, STONE, 0, lit); return this; }
  mesh(name, lit, glow, air) { const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', this.P, 3); F('normal', this.N, 3); F('color', this.C, 3); F('aU', this.U, 2); F('aF', this.F, 4); F('aK', this.K, 2); g.computeBoundingSphere(); const o = new THREE.Mesh(g, wallMat(lit, glow, air)); o.name = name; return o; }
}
// one material for them all: the windows are drawn by the shader, and melt into an even tone where they grow too small to see
const wallMat = (lit, glow, air) => once(`landmark${lit},${glow},${air}`, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, fog: false }), U = { uLit: { value: lit }, uGlow: { value: glow }, uAir: { value: air } }; m.customProgramCacheKey = () => 'landmark';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), U);
    s.vertexShader = 'attribute vec2 aU, aK; attribute vec4 aF; varying vec2 vU, vK; varying vec4 vF; varying vec3 vLw, vLn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aU; vK = aK; vF = aF; vLw = (modelMatrix * vec4(transformed, 1.0)).xyz; vLn = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = SKY_GLSL + '\nuniform float uLit, uGlow, uAir; varying vec2 vU, vK; varying vec4 vF; varying vec3 vLw, vLn; float lmWin, lmOn, lmSill; float lmH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 c = vU / vF.xy, a = max(fwidth(c), vec2(1e-4)), q = abs(fract(c) - 0.5), h = vF.zw * 0.5; vec2 e; if (vF.z >= 1.0) e.x = 1.0; else e.x = clamp((h.x - q.x) / a.x + 0.5, 0.0, 1.0); if (vF.w >= 1.0) e.y = 1.0; else e.y = clamp((h.y - q.y) / a.y + 0.5, 0.0, 1.0);
        e = mix(e, min(vF.zw, vec2(1.0)), smoothstep(vec2(0.35), vec2(0.9), a)); lmWin = e.x * e.y; if (vF.z <= 0.0) lmWin = 0.0; vec2 w0 = (fract(c) - 0.5) / vF.zw + 0.5; lmSill = (1.0 - smoothstep(0.12, 0.2, 1.0 - w0.y)) * (1.0 - smoothstep(0.1, 0.35, a.y)) * step(vF.w, 0.99);          // near by, the window lies in its reveal: a shadow under its head
        vec2 id = floor(vec2(vU.x / 3.2, vU.y / 4.2)); lmOn = step(1.0 - 0.62 * uLit, lmH(id)) * (0.55 + 0.45 * lmH(id + 7.0));
        vec3 n = normalize(vNormal), v = normalize(vViewPosition); float f = pow(1.0 - abs(dot(n, v)), 3.0); vec3 g = mix(vec3(0.045, 0.085, 0.15), vec3(0.34, 0.48, 0.62), 0.22 + 0.6 * f + 0.10 * lmH(id + 3.0)) * mix(1.0, 0.45, uLit) * (1.0 - 0.6 * lmSill);
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.96 + 0.07 * lmH(id + 11.0)), vK.x > 0.5 ? g : diffuseColor.rgb * 0.52, lmWin); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.25, lmWin * vK.x);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.78, 0.47) * (lmWin * vK.x * lmOn * uLit * 0.9) + vColor.rgb * uGlow * vK.y;')
      .replace('#include <opaque_fragment>', `{ vec3 v = normalize(vLw - cameraPosition), n = normalize(vLn); if (dot(n, v) > 0.0) n = -n; vec3 r = reflect(v, n); r.y = abs(r.y); outgoingLight = mix(outgoingLight, skyCol(normalize(r), 0.0), lmWin * vK.x * (1.0 - lmSill) * (0.20 + 0.5 * pow(1.0 - abs(dot(n, v)), 3.0)) * (1.0 - 0.7 * lmOn * uLit));
        float far = distance(vLw, cameraPosition); outgoingLight = mix(outgoingLight, mix(skHor, skHor * vec3(0.66, 0.84, 1.06), smoothstep(0.0, 46.0, vLw.y)), uAir * smoothstep(60.0, 420.0, far) * (1.0 - 0.45 * smoothstep(4.0, 60.0, vLw.y))); }
        #include <opaque_fragment>`); };
  return m; });
const kept = (name, lit, air, glow, build) => once(`lm${name}${lit},${air}`, () => { const k = new Block(); build(k); return k.mesh(name, lit, glow, air); }).clone();

// ---------------------------------------------------------------- the one with the clock. A brown shaft with a taller bay on each side of it; above 150 m it steps in,
// ribbed all the way, and every step ends in a row of fins of unlike height
export const docomo = ({ lit = 0, air = 0.8 } = {}) => kept('the tower with the clock', lit, air, 0.12 + 0.8 * lit, (k) => {
  const A = 0xb59a80, B = 0xc4aa8e, C = 0xd2ba9f, D = 0x8d7763;
  k.box(0, 0, 54, 54, 0, 9, D, GRID); k.box(0, 0, 38, 38, 0, 150, A, SMALL);
  for (let i = 0; i < 4; i++) { k.at(0, 0, i * PI / 2);
    k.box(-10.5, 19.2, 9, 3.4, 0, 158, A, RIBS); k.box(10.5, 19.2, 9, 3.4, 0, 158, A, RIBS); k.box(0, 18.2, 12, 3, 0, 150, B, [[3.0, 4.2, 0.72, 0.82, 1], STONE, STONE, STONE]);                   // the lift shaft of glass between two ribs
    k.box(-17.6, 17.6, 5.2, 5.2, 0, 153, A, RIBS); for (let j = 0; j < 9; j++) k.box(-15.5 + j * 3.9, 19.0, 0.9, 1.2, 146, 8 + (j * 7 % 5) * 1.3, B); }
  k.at(0, 0); const step = (w, y, h, c, n, up) => { k.box(0, 0, w, w, y, h, c, RIBS); for (let i = 0; i < 4; i++) { k.at(0, 0, i * PI / 2); k.box(0, w / 2 + 0.5, w * 0.62, 1.6, y - 1, h + up, c, RIBS); for (let j = 0; j < n; j++) { const x = (j / (n - 1) - 0.5) * w; k.box(x, w / 2 + 0.2, 0.8, 1.3, y, h + 0.6 + up * (1 - abs(x) / w * 1.5) + (j * 5 % 3) * 0.6, C); } } k.at(0, 0); };
  step(32, 150, 40, B, 9, 5); step(26, 190, 14, C, 8, 4); step(20, 204, 14, C, 7, 4); step(12, 218, 13, C, 5, 3); step(7.6, 231, 9, C, 4, 1);
  // aerials: round dishes on the steps
  for (const [x, y, z] of [[13, 195, 13], [-13, 195, 13], [10, 209, 10], [-10, 209, -10], [6, 223, 7], [-6, 222, 7], [13, 194, -13]]) { const p = []; for (let i = 0; i < 10; i++) p.push([x + 1.9 * cos(i * PI / 5), y + 1.9 * sin(i * PI / 5), z + 1.2]); for (let i = 0; i < 10; i += 2) k.quad([[x, y, z + 0.7], p[i], p[(i + 1) % 10], p[(i + 2) % 10]], 0xf0efec); }
  // the spire: a lattice mast, red and white by turns
  for (let i = 0; i < 8; i++) { const y = 240 + i * 4, r = 1.5 - i * 0.14, c = i % 2 ? 0xf3f1ee : 0xd8392e; for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { k.bar([a * r, y, b * r], [a * (r - 0.14), y + 4, b * (r - 0.14)], 0.26, c); k.bar([a * r, y, b * r], [-b * r, y + 4, a * r], 0.14, c); } }
  // the clock, 15 m across: no dial, only twelve strokes and two hands on the ribs
  const Z = 17.4, Y = 166; for (let i = 0; i < 12; i++) { const a = i * PI / 6, l = i % 3 ? 5.9 : 5.2; k.bar([sin(a) * l, Y + cos(a) * l, Z], [sin(a) * 7.6, Y + cos(a) * 7.6, Z], i % 3 ? 0.5 : 0.8, 0xfffaf0); }
  k.bar([0, Y, Z + 0.4], [-3.0, Y + 2.7, Z + 0.4], 0.75, 0xfffaf0); k.bar([0, Y, Z + 0.4], [4.6, Y + 4.4, Z + 0.4], 0.55, 0xfffaf0);
});

// ---------------------------------------------------------------- the city hall: a body of 127 m between two towers; from half way up each of them is a square turned on its corner,
// open at the top, and in the opening a white drum with dishes
export const tocho = ({ lit = 0, air = 0.8 } = {}) => kept('the city hall', lit, air, 0, (k) => {
  const S = 0xd9d8d4, T = 0xe6e5e1, M = 0xc9c9c6; k.box(0, 6, 120, 40, 0, 14, M, GRID);
  k.box(0, 0, 42, 26, 0, 127, S, [SLOT, STONE, SLOT, STONE], M); for (let y = 24; y < 127; y += 12.6) k.box(0, 13.2, 42, 1.4, y - 0.8, 1.6, T); k.box(0, 13.4, 30, 1.2, 14, 14, T, PAIR);
  for (const e of [-1, 1]) { const x = e * 34; k.box(x, 0, 30, 30, 0, 150, S, GRID, M); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { k.box(x + a * 13.5, b * 13.5, 9, 9, 0, 166, T, PAIR, M); k.box(x + a * 9.5, b * 9.5, 8, 8, 150, 34, T, PAIR, M); }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.box(x + a * 15.4, b * 15.4, a ? 1.6 : 8, b ? 1.6 : 8, 0, 160, T, PAIR, M);
    k.at(x, 0, PI / 4); k.box(0, 0, 24, 24, 150, 66, S, PAIR, M); k.wall(Array.from({ length: 18 }, (_, i) => [8.6 * sin((i - 9) * PI / 9), 8.6 * cos((i - 9) * PI / 9)]), 216, 234, 0xf6f6f4, RIBS, { close: true, top: 0xe4e4e2 });
    for (let i = 0; i < 4; i++) { k.at(x, 0, PI / 4 + i * PI / 2); k.box(-10.4, 10.4, 3.2, 3.2, 216, 27, T, PAIR); k.box(-7.2, 11.2, 3.4, 1.6, 216, 10, T, PAIR); k.box(7.2, 11.2, 3.4, 1.6, 216, 10, T, PAIR); k.box(0, 11, 18, 2.2, 238, 5, T, PAIR, M); k.quad([[-1.6, 226, 9.2], [1.6, 226, 9.2], [1.6, 229.4, 9.6], [-1.6, 229.4, 9.6]], 0x4a4e54); k.quad([[-5.4, 221, 7.6], [-3, 221, 8.8], [-3, 223.6, 9], [-5.4, 223.6, 7.8]], 0x4a4e54); } k.at(0, 0); }
});

// ---------------------------------------------------------------- Tokyo Tower: four legs that lean together, bands of orange and white above the lower deck
export const tokyoTower = ({ lit = 0, air = 0.8 } = {}) => kept('Tokyo Tower', lit, air, 0.10 + 0.75 * lit, (k) => {
  const O = 0xe8482a, W = 0xf6f2ec, R = [[0, 42], [20, 34], [45, 26], [75, 18.6], [105, 13.4], [145, 9.2], [200, 6.0], [250, 3.6]], half = (y) => { for (let i = 1; i < R.length; i++) if (y <= R[i][0]) { const [a, b] = [R[i - 1], R[i]], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 3; };
  const Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]], paint = (y) => y < 145 ? O : [O, W, O, W, O, W][min(5, Math.floor((y - 158) / 16))] || O;
  // the legs: each a lattice of its own as far as the arch
  const leg = (y) => 7.5 - y * 0.045; for (let y = 0; y < 45; y += 7.5) for (const [a, b] of Q) { const h0 = half(y), h1 = half(y + 7.5), l0 = leg(y), l1 = leg(y + 7.5), C = (h, l) => [[h, h], [h - l, h], [h - l, h - l], [h, h - l]], A = C(h0, l0), B = C(h1, l1); for (let i = 0; i < 4; i++) { const p = A[i], q = B[i], n = B[(i + 1) % 4], m = A[(i + 1) % 4]; k.bar([a * p[0], y, b * p[1]], [a * q[0], y + 7.5, b * q[1]], 0.62, O); k.bar([a * p[0], y, b * p[1]], [a * n[0], y + 7.5, b * n[1]], 0.30, O); k.bar([a * p[0], y, b * p[1]], [a * m[0], y, b * m[1]], 0.26, O); } }
  for (let i = 0; i < 4; i++) { k.at(0, 0, i * PI / 2); const N = 12, arch = (t) => { const x = (t * 2 - 1) * 24, y = 45 - 20 * (x / 24) ** 2 + 0; return [x, y, half(y) - 0.4]; }; for (let j = 0; j < N; j++) k.bar(arch(j / N), arch((j + 1) / N), 0.55, O); } k.at(0, 0);
  let y = 45; while (y < 250) { const h = max(6.2, half(y) * 0.62), y1 = min(250, y + h), a = half(y), b = half(y1), c = paint((y + y1) / 2), t = y < 145 ? 0.62 : 0.42; for (let i = 0; i < 4; i++) { const [p, q] = [Q[i], Q[(i + 1) % 4]]; k.bar([p[0] * a, y, p[1] * a], [p[0] * b, y1, p[1] * b], t, c); k.bar([p[0] * a, y, p[1] * a], [q[0] * a, y, q[1] * a], t * 0.6, c); const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (a > 7) { k.bar([p[0] * a, y, p[1] * a], [m[0] * b, y1, m[1] * b], t * 0.5, c); k.bar([q[0] * a, y, q[1] * a], [m[0] * b, y1, m[1] * b], t * 0.5, c); } else { k.bar([p[0] * a, y, p[1] * a], [q[0] * b, y1, q[1] * b], t * 0.5, c); k.bar([q[0] * a, y, q[1] * a], [p[0] * b, y1, p[1] * b], t * 0.5, c); } } y = y1; }
  // the lift in the middle, the two decks, the house under it
  k.box(0, 0, 6, 6, 0, 145, 0xd9d2c8, GRID); k.box(0, 0, 25, 25, 143, 2.4, 0xd8d6d2); k.box(0, 0, 27.5, 27.5, 145.4, 4.4, W, [2.2, 4.4, 0.9, 0.62, 1]); k.box(0, 0, 25.5, 25.5, 149.8, 4.6, W, [2.2, 4.6, 0.9, 0.62, 1]); k.box(0, 0, 22, 22, 154.4, 3, 0xe9e7e3);
  const ring = (r) => Array.from({ length: 16 }, (_, i) => [r * sin((i - 8) * PI / 8), r * cos((i - 8) * PI / 8)]); k.wall(ring(5), 222, 226, W, STONE, { close: true, top: W }); k.wall(ring(6.6), 247, 251.6, W, [1.4, 4.6, 0.9, 0.55, 1], { close: true, top: W }); k.wall(ring(6.0), 251.6, 255, O, STONE, { close: true, top: O }); k.box(0, 0, 62, 44, 0, 21, 0xe3dfd8, [4, 4.2, 0.7, 0.5, 1], 0xc9c6c0);
  // the mast
  for (let i = 0; i < 10; i++) { const a = 255 + i * 7.8, r = i < 5 ? 2.0 - i * 0.16 : 0.75 - (i - 5) * 0.1, c = [O, O, W, W, O, O, O, W, O, O][i]; if (i < 5) for (const p of Q) { k.bar([p[0] * r, a, p[1] * r], [p[0] * (r - 0.16), a + 7.8, p[1] * (r - 0.16)], 0.3, c); k.bar([p[0] * r, a, p[1] * r], [-p[1] * r, a + 7.8, p[0] * r], 0.18, c); } else k.bar([0, a, 0], [0, a + 7.8, 0], max(0.3, r), c); }
});

// ---------------------------------------------------------------- the tower on the hill of Roppongi: a rounded core of glass, four curved shells laid round it like armour, their shoulders cut slantwise
export const moriTower = ({ lit = 0, air = 0.8 } = {}) => kept('the tower of Roppongi', lit, air, 0, (k) => {
  const arc = (r, a0, a1, n, e = 3.2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, s = sin(a), c = cos(a), q = r / Math.pow(Math.pow(abs(s), e) + Math.pow(abs(c), e), 1 / e); return [q * s, q * c]; });
  k.wall(arc(35, -PI, PI, 48).slice(0, 48), 0, 230, 0x9fb4c2, GLASS, { close: true, top: 0xaab4ba }); k.wall(arc(31, -PI, PI, 32).slice(0, 32), 230, 236, 0xc6ced2, RIBS, { close: true, top: 0x9aa2a6 });
  for (let i = 0; i < 4; i++) { k.at(0, 0, PI / 4 + i * PI / 2); const half = 0.56, P = arc(39, -half + PI / 4, half + PI / 4, 14).map(([x, z]) => { const a = -PI / 4; return [x * cos(a) + z * sin(a), -x * sin(a) + z * cos(a)]; }), m = P[14][0], top = (x) => 236 - 26 * Math.pow(abs(x) / abs(m), 2.2); k.wall(P, 8, top, 0xd4d9db, LONG); for (const j of [0, 14]) { const [x, z] = P[j], l = 5; k.quad(j ? [[x, 8, z], [x * 0.9, 8, z - l], [x * 0.9, top(x), z - l], [x, top(x), z]] : [[x * 0.9, 8, z - l], [x, 8, z], [x, top(x), z], [x * 0.9, top(x), z - l]], 0xb7bfc3); } }
  k.at(0, 0); for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.bar([28 * sin(a), 236, 28 * cos(a)], [36 * sin(a), 241, 36 * cos(a)], 0.6, 0xc9cfd2); } k.box(0, 0, 96, 84, 0, 12, 0xc9c0b2, GRID);
});

// ---------------------------------------------------------------- two more of the west side
export const mitsui = ({ lit = 0, air = 0.8 } = {}) => kept('the black tower', lit, air, 0, (k) => { const D = 0x2c343c, S = 0x8b959c; k.box(0, 0, 62, 40, 0, 212, D, [GLASS, STONE, GLASS, STONE], 0x4a5258); for (const e of [-1, 1]) { k.box(e * 32.5, 0, 3.4, 44, 0, 222, S, STONE); for (let i = 0; i < 6; i++) { const y = 14 + i * 33; for (const f of [-1, 1]) k.bar([e * 34.5, y, -f * 20], [e * 34.5, y + 33, f * 20], 1.0, 0xc3cacd); k.bar([e * 34.4, y, -20], [e * 34.4, y, 20], 0.7, 0xc3cacd); } } for (const z of [-20.4, 20.4]) for (const y of [70, 140, 206]) k.box(0, z, 62, 0.8, y, 6, 0x6d767c, RIBS); });
export const sompo = ({ lit = 0, air = 0.8 } = {}) => kept('the tower with the skirt', lit, air, 0, (k) => { const C = 0xb9ada0, out = (y) => y < 78 ? 13 * (1 - y / 78) ** 2.1 : 0, N = 9; for (const [z, s] of [[1, 1], [-1, -1]]) { k.at(0, 0, z > 0 ? 0 : PI); for (let i = 0; i < N; i++) { const a = i * 78 / N, b = (i + 1) * 78 / N; k.quad([[-26, a, 17 + out(a)], [26, a, 17 + out(a)], [26, b, 17 + out(b)], [-26, b, 17 + out(b)]], C, [3.25, 4.2, 0.62, 0.56, 1]); for (const e of [-1, 1]) k.quad(e > 0 ? [[26, a, 17 + out(a)], [26, a, 0], [26, b, 0], [26, b, 17 + out(b)]] : [[-26, a, 0], [-26, a, 17 + out(a)], [-26, b, 17 + out(b)], [-26, b, 0]], C); } } k.at(0, 0); k.box(0, 0, 52, 34, 78, 116, C, [[3.25, 4.2, 0.62, 0.56, 1], STONE, [3.25, 4.2, 0.62, 0.56, 1], STONE]); k.box(0, 0, 40, 22, 194, 6, 0xa89c90, RIBS); });
