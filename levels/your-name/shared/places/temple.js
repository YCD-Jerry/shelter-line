// A temple in a quarter of Tokyo that was never rebuilt: the clay wall along the lane, cream plaster between dark posts under a coping of tiles; the gate; the hall
// behind it with its great roof; the bell under a roof of its own. After the temples of Yotsuya and Wakaba, none of them in particular, the name is invented.
// Everything stands on y = 0 and looks toward -z (the street, or whoever comes); x to the viewer's left. As large as the people (LIFE, about twice life).
//
//   earthWall()          one bay of the wall, BAY long: set them side by side, end to end, they follow a bend; earthWall(true): without what one sees from close by
//   templeGate()         two thick posts, two behind them, a gable roof across; its doors stand open. 6.4 m wide between the walls
//   templeHall()         five bays under a hipped and gabled roof, a flight of steps, white paper behind the lattice. HALL: { w, d, h }, eaves and all
//   belfry()             four posts that lean toward each other, a green bell, a beam on ropes to strike it with (getObjectByName('beam on ropes') turns about its x)
//   tiled(T, at, { lo, hi, n })      one slope of round and flat tiles laid by turns, on any surface: at(u, t) => [x, y, z], t metres up from the eave, u along it from lo(t) to hi(t); n: how far up it goes
//   tileMat()            what they are burnt from
import * as THREE from 'three';
import { Kit, box, once, tube, lathe, WOOD, METAL, PAINT as FLAT } from 'models/core.js';
import { aged, thin } from 'models/lanehouse.js';
import { front, throws } from './lightshade.js';

const { sin, cos, PI, min, max, abs, hypot, round, floor } = Math, TAU = PI * 2;
export const BAY = 3.6, WALLH = 4.9, HALL = { w: 23, d: 19, h: 15.4 };
const POST = 0x5b4031, BOARD = 0x4a3428, CREAM = 0xf6e2b4, STONE = 0xb7b0a2, WHITE = 0xf4efe2;

// ---------------------------------------------------------------- tiles. uv: x the number of the row, y metres up the slope
export const tileMat = () => once('temple tiles', () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, side: THREE.DoubleSide }); m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp; varying vec2 vTu;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vTp = position; vTu = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vTp; varying vec2 vTu;
      float tH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float tN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(tH(i), tH(i + vec2(1, 0)), f.x), mix(tH(i + vec2(0, 1)), tH(i + vec2(1, 1)), f.x), f.y); }`)
    // each tile has a tone of its own and a dark joint where the next one lies on it; rain has left the lower ones paler, moss sits in the hollows
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float len = vTu.x < 0.0 ? 0.34 : 0.62, k = vTu.y / len, id = tH(vec2(floor(vTu.x) + 7.0, floor(k) + 40.0)), f = fract(k), near = 1.0 - smoothstep(0.05, 0.22, fwidth(k)); vec2 q = vTp.xz + 60.0;
        diffuseColor.rgb *= mix(1.0, 0.80 + 0.36 * id, 0.35 + 0.65 * near) * (0.90 + 0.20 * tN(q * 0.45)); diffuseColor.rgb *= 1.0 - 0.52 * near * (1.0 - smoothstep(0.0, 0.13, f)); diffuseColor.rgb *= 1.0 + 0.14 * near * smoothstep(0.80, 1.0, f);
        float moss = smoothstep(0.60, 0.80, tN(q * 0.8 + 9.0) * 0.6 + tN(q * 3.1) * 0.4) * step(vTu.x, 0.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.23, 0.12), moss * 0.55); }`); };
  m.customProgramCacheKey = () => 'temple tiles'; return m; });
export class Tiles {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.shade = 0; this.m = new THREE.Matrix4(); }
  v(p, n, u, t, c) { const e = this.m.elements, P = (x, y, z, w) => [0, 1, 2].map((i) => e[i] * x + e[i + 4] * y + e[i + 8] * z + w * e[i + 12]); this.P.push(...P(...p, 1)); this.N.push(...P(...n, 0)); this.U.push(u, t); this.C.push(c.r, c.g, c.b); return this.P.length / 3 - 1; }
  // everything f draws is set down at x, y, z and turned by ry
  at(x, y, z, ry, f) { const was = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); f(this); this.m.copy(was); return this; }
  mesh(name) { const { P, N, I } = this, g = new THREE.BufferGeometry();
    // (every triangle is turned round, if need be, to look where its corners say it looks)
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], q = cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]); if (q[0] * (N[a] + N[b] + N[c]) + q[1] * (N[a + 1] + N[b + 1] + N[c + 1]) + q[2] * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
    for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.I); g.computeBoundingSphere(); const o = new THREE.Mesh(g, tileMat()); o.castShadow = o.receiveShadow = true; o.name = name; return throws(o, this.shade); }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// how a surface at(u, t) lies at a spot: across, up the slope, out of it
const frameAt = (at, u, t) => { const e = 0.05, a = unit(sub(at(u + e, t), at(u - e, t))), b = unit(sub(at(u, t + e), at(u, t - e))); let n = unit(cross(b, a)); if (n[1] < 0) n = n.map((v) => -v); return { p: at(u, t), a, b, n }; };
export function tiled(T, at, { lo, hi, n, step = 0.6, r = 0.155, rows = 6, round: seg = 5, tone = 0x727b85, ends = true }) {
  const c = new THREE.Color(tone), pale = c.clone().multiplyScalar(1.22), dark = c.clone().multiplyScalar(0.62), w = hi(0) - lo(0), m = max(1, Math.round(w / step)), d = w / m;
  // the stretch of the slope that a row laid at u covers: from the eave up to where a hip cuts it off
  const reach = (u) => { if (u >= lo(n) - 1e-6 && u <= hi(n) + 1e-6 && u >= lo(0) - 1e-6) return [0, n]; let t = 0; while (t < n && u >= lo(t) - 1e-6 && u <= hi(t) + 1e-6) t += 0.02; return [0, t]; };
  // what they lie on: a dark sheet a hand below, so that no light comes through where a hip cuts the rows off
  // (it throws the roof's shadow: lightshade.js. So do the round ones, which draw their stripes on those beside them: a tent of two planes in each, too deep inside to be seen)
  front(T, () => { const o = T.P.length / 3, q = 8, k = rows + 2; for (let j = 0; j <= k; j++) for (let i = 0; i <= q; i++) { const t = n * j / k, a = lo(t), F = frameAt(at, a + (hi(t) - a) * i / q, min(t, n - 0.01)); T.v(plus(F.p, F.n, -0.07), F.n, -0.5, 0.3, dark); } for (let j = 0; j < k; j++) for (let i = 0; i < q; i++) { const a = o + j * (q + 1) + i; T.I.push(a, a + q + 1, a + 1, a + 1, a + q + 1, a + q + 2); }
    for (let i = 0; i <= m; i++) { const u = lo(0) + i * d, [t0, t1] = reach(u); if (t1 - t0 < 0.12) continue; const k = max(1, Math.ceil(rows * (t1 - t0) / n)), o = T.P.length / 3; for (let j = 0; j <= k; j++) { const F = frameAt(at, u, t0 + (t1 - t0) * j / k); for (const [x, y] of [[-0.74, 0], [0, 0.84], [0.74, 0]]) T.v(plus(plus(F.p, F.a, x * r), F.n, y * r), F.n, -0.5, 0.3, dark); } for (let j = 0; j < k; j++) for (const e of [0, 1]) { const a = o + j * 3 + e; T.I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } } });
  for (let i = 0; i <= m; i++) {
    const u = lo(0) + i * d, [t0, t1] = reach(u);      // the round ones
    if (t1 - t0 > 0.12) { const k = max(1, Math.ceil(rows * (t1 - t0) / n)), o = T.P.length / 3; for (let j = 0; j <= k; j++) { const t = t0 + (t1 - t0) * j / k, F = frameAt(at, u, t); for (let s = 0; s <= seg; s++) { const a = PI * s / seg, x = cos(a) * r, y = sin(a) * r * 1.05, N = unit(plus(F.n.map((v) => v * sin(a)), F.a, cos(a))); T.v(plus(plus(F.p, F.a, x), F.n, y), N, i + 1, t, c); } }
      for (let j = 0; j < k; j++) for (let s = 0; s < seg; s++) { const q = o + j * (seg + 1) + s; T.I.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
      if (ends) { const F = frameAt(at, u, t0), O = F.b.map((v) => -v), e = plus(F.p, F.n, r * 0.35); for (const [R, z, col] of [[r * 1.12, 0.03, pale], [r * 0.62, 0.06, c]]) { const b = T.v(plus(e, O, z), O, 0.5, 0.3, col); for (let s = 0; s <= 10; s++) { const a = TAU * s / 10; T.v(plus(plus(plus(e, O, z - 0.02), F.a, cos(a) * R), F.n, sin(a) * R), O, 0.5, 0.3, col); if (s) T.I.push(b, b + s, b + s + 1); } } } }
    if (i === m) break; const a = u + r * 0.7, b = u + d - r * 0.7, [, e] = reach(u + d / 2);      // and the flat ones between them, a little hollow
    if (e < 0.1) continue; const k = max(1, Math.ceil(rows * e / n)), o = T.P.length / 3; for (let j = 0; j <= k; j++) { const t = e * j / k; for (const [x, y, s] of [[a, 0.03, 0.5], [(a + b) / 2, -0.035, 0], [b, 0.03, -0.5]]) { const F = frameAt(at, x, t); T.v(plus(F.p, F.n, y), unit(plus(F.n, F.a, s)), -i - 1, t, dark); } }
    for (let j = 0; j < k; j++) for (let s = 0; s < 2; s++) { const q = o + j * 3 + s; T.I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
    if (ends) { const F = frameAt(at, (a + b) / 2, 0), O = F.b.map((v) => -v), q = T.P.length / 3; for (const [x, y] of [[-1, 0.05], [1, 0.05], [1, -0.11], [-1, -0.11]]) T.v(plus(plus(plus(F.p, F.a, x * d / 2), F.n, y), O, 0.02), O, 0.5, 0.3, pale); T.I.push(q, q + 1, q + 2, q, q + 2, q + 3); } }
}
// a ridge: flat tiles laid in layers, a round one on them, along a line of points; h high, w wide; at the ends the demon's face, as a plate with two horns
export function ridge(T, line, { h = 0.5, w = 0.34, tone = 0x68717b, face = [0, 0] } = {}) {
  const c = new THREE.Color(tone), n = max(2, round(h / 0.13)), dir = (i) => unit(sub(line[min(line.length - 1, i + 1)], line[max(0, i - 1)])), side = line.map((_, i) => unit(cross(dir(i), [0, 1, 0]))), J = [];
  for (let j = 0; j < n; j++) { const y = h * j / n; J.push([w / 2 - (j % 2 ? 0.035 : 0), y, 0.70 + 0.3 * (j % 2 ? 0 : 1)], [w / 2 - (j % 2 ? 0.035 : 0), y + h / n, 0.70 + 0.3 * (j % 2 ? 0 : 1)]); }
  for (const s of [-1, 1]) for (let j = 0; j < J.length; j += 2) { const o = T.P.length / 3, k = c.clone().multiplyScalar(J[j][2]); line.forEach((p, i) => { for (const [x, y] of [J[j], J[j + 1]]) T.v(plus([p[0], p[1] + y, p[2]], side[i], s * x), side[i].map((v) => v * s), 0.5, i * 0.62 + 0.3, k); }); for (let i = 0; i < line.length - 1; i++) T.I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3); }
  front(T, () => { const o = T.P.length / 3, x = w / 2 - 0.06, y = h + w * 0.42; line.forEach((p, i) => { for (const [a, b] of [[-x, 0], [-x, y], [x, y], [x, 0]]) T.v(plus([p[0], p[1] + b, p[2]], side[i], a), [0, 1, 0], 0.5, 0.3, c); }); for (let i = 0; i < line.length - 1; i++) for (let s = 0; s < 3; s++) { const q = o + i * 4 + s; T.I.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } });      // (its shadow)
  const o = T.P.length / 3, R = w * 0.40, seg = 6; line.forEach((p, i) => { for (let s = 0; s <= seg; s++) { const a = -0.25 + (PI + 0.5) * s / seg, N = unit(plus([0, sin(a), 0], side[i], cos(a))); T.v(plus([p[0], p[1] + h + R * 0.3, p[2]], N, R), N, 3, i * 0.62, c); } }); for (let i = 0; i < line.length - 1; i++) for (let s = 0; s < seg; s++) { const q = o + i * (seg + 1) + s; T.I.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
  [0, line.length - 1].forEach((i, e) => { const K = face[e]; if (!K) return; const p = line[i], d = dir(i).map((v) => v * (e ? 1 : -1)), S = side[i], q = [[-0.62, -0.35], [0.62, -0.35], [0.70, 0.10], [0.46, 0.44], [0.30, 0.74], [0.13, 0.60], [-0.13, 0.60], [-0.30, 0.74], [-0.46, 0.44], [-0.70, 0.10]];
    for (const [z, k] of [[0.16, 1.0], [-0.10, 0.6]]) { const b = T.P.length / 3, C = c.clone().multiplyScalar(k * 1.1); T.v(plus([p[0], p[1] + h * 0.4, p[2]], d, z), d.map((v) => v * Math.sign(z)), 0.5, 0.3, C); for (const [x, y] of q) T.v(plus(plus([p[0], p[1] + y * K * h / 0.5, p[2]], S, x * K), d, z), d.map((v) => v * Math.sign(z)), 0.5, 0.3, C); for (let s = 0; s < q.length; s++) T.I.push(b, b + 1 + s, b + 1 + (s + 1) % q.length); }
    const b = T.P.length / 3; q.forEach(([x, y], s) => { const N = unit(plus([0, y - 0.3, 0], S, x)); for (const z of [0.16, -0.10]) T.v(plus(plus([p[0], p[1] + y * K * h / 0.5, p[2]], S, x * K), d, z), N, 0.5, 0.3, c); }); for (let s = 0; s < q.length; s++) { const a = b + s * 2, e2 = b + (s + 1) % q.length * 2; T.I.push(a, a + 1, e2, e2, a + 1, e2 + 1); } });
}
const old = (k, amount, name) => { const o = new THREE.Mesh(k.geo(0.12, 1.2), aged(amount)); o.castShadow = o.receiveShadow = true; o.name = name; return throws(o, k.shade); };

// ---------------------------------------------------------------- the wall
export const earthWall = (far = false) => once('temple wall' + far, () => {
  const g = new THREE.Group(), k = new Kit(7), T = new Tiles(), L = BAY, H = 3.86, r = k.r;
  // a foot of cut stone in two courses, boards before the plaster as high as one's hip, posts, a beam under the eaves
  if (far) k.add(thin(L, 0.8, 0.86), STONE, FLAT, 0, 0.4, 0); else for (const [y, h, off] of [[0, 0.44, 0], [0.44, 0.36, 0.5]]) for (let i = -1; i < 4; i++) { const a = max(-L / 2, -L / 2 + (i + off) * 1.2), b = min(L / 2, -L / 2 + (i + 1 + off) * 1.2); if (b - a < 0.2) continue; k.add(box(b - a - 0.025, h - 0.02, 0.88 - y * 0.10, 0.045), STONE, FLAT, (a + b) / 2, y + h / 2, 0, { v: 0.20 }); }
  front(k, () => k.add(thin(L, H - 0.8, 0.56), CREAM, FLAT, 0, (H + 0.8) / 2, 0, { v: 0.05 }));
  for (const s of [-1, 1]) { if (far) k.add(thin(L, 1.12, 0.05), BOARD, WOOD, 0, 1.36, s * 0.30); else k.add(thin(L, 1.12, 0.02), 0x2e211a, FLAT, 0, 1.36, s * 0.29); if (!far) for (let i = 0; i < 10; i++) k.add(thin(L / 10 - 0.02, 1.12, 0.05), BOARD, WOOD, -L / 2 + (i + 0.5) * L / 10, 1.36, s * (0.30 + 0.012 * (i % 2)), { v: 0.26, g: 1 }); k.add(thin(L, 0.12, 0.13), POST, WOOD, 0, 1.96, s * 0.31); k.add(thin(L, 0.15, 0.16), POST, WOOD, 0, 0.86, s * 0.31); k.add(thin(L, 0.24, 0.15), POST, WOOD, 0, H - 0.12, s * 0.30); k.add(thin(0.27, H - 0.8, 0.10), POST, WOOD, -L / 2, (H + 0.8) / 2, s * 0.32, { g: 1 }); }
  front(k, () => k.add(thin(L, 0.10, 1.62), 0x6b5240, WOOD, 0, H + 0.05, 0)); if (!far) for (let i = 0; i < 9; i++) k.add(thin(0.10, 0.12, 1.66), 0x7a5f48, WOOD, -L / 2 + (i + 0.5) * L / 9, H - 0.02, 0, { g: 2 });
  front(k, () => k.add(thin(L, 0.8, 0.78), STONE, FLAT, 0, 0.4, 0));      // (inside the cut stones: their shadow)
  g.add(old(k, 0.95, 'temple wall'));
  // the coping: both ways down from the middle
  const run = 0.98, up = 0.44, at = (u, t) => [u, H + 0.12 + up * t / run, -run + 0.12 + t * 0.92];
  for (const ry of [0, PI]) T.at(0, 0, 0, ry, () => tiled(T, at, { lo: () => -L / 2 + 0.257, hi: () => L / 2 - 0.257, n: run, step: 0.514, r: 0.125, rows: 1, round: far ? 3 : 5, ends: true }));
  for (const ry of [0, PI]) T.at(0, 0, 0, ry, () => { const c = new THREE.Color(0x727b85).multiplyScalar(0.62); for (const e of [-1, 1]) { const q = T.P.length / 3; for (const [u, t] of [[e * L / 2, 0], [e * (L / 2 - 0.2), 0], [e * L / 2, run], [e * (L / 2 - 0.2), run]]) T.v(at(u, t), [0, 0.9, -0.43], -9, t, c); T.I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
  ridge(T, [[-L / 2 - 0.01, H + 0.50, 0], [0, H + 0.50, 0], [L / 2 + 0.01, H + 0.50, 0]], { h: 0.26, w: 0.34 });
  const t = T.mesh('temple wall tiles'); g.add(t); g.name = 'temple wall'; return g; });

// the wall as a pool in the lane shows it, one bay: no board and no tile of it (onlyWet, lightshade.js)
export const wallWet = () => once('temple wall in the wet', () => { const k = new Kit(7), L = BAY, H = 3.86, g = new THREE.Group(); k.add(thin(L, 0.8, 0.86), STONE, FLAT, 0, 0.4, 0); k.add(thin(L, H - 0.8, 0.56), CREAM, FLAT, 0, (H + 0.8) / 2, 0); k.add(thin(L, 1.12, 0.62), BOARD, WOOD, 0, 1.36, 0); k.add(thin(L, 0.24, 0.72), POST, WOOD, 0, H - 0.12, 0);
  k.add(thin(0.27, H - 0.8, 0.70), POST, WOOD, -L / 2, (H + 0.8) / 2, 0, { g: 1 }); k.add(thin(L, 0.10, 1.62), 0x6b5240, WOOD, 0, H + 0.05, 0); for (const e of [-1, 1]) k.add(thin(L, 0.08, 1.04), 0x646d76, FLAT, 0, H + 0.36, e * 0.46, { rx: e * 0.42 }); k.add(thin(L, 0.34, 0.34), 0x5d656e, FLAT, 0, H + 0.68, 0); g.add(old(k, 0.95, 'temple wall in the wet')); g.name = 'temple wall in the wet'; return g; });

// ---------------------------------------------------------------- a gable roof across: ridge along x, w long, d deep (eaves and all), from y up by h
function gableRoof(T, k, { w, d, y, h, step = 0.6, bow = 0.30, wall = true, r = 0.155 }) {
  const D = d / 2, rise = (t) => h * (0.72 * t / D + 0.28 * (t / D) ** 2), sag = (u) => bow * (2 * abs(u) / w) ** 3, at = (u, t) => [u, y + rise(t) + sag(u) * (1 - 0.6 * t / D), -D + t];
  for (const ry of [0, PI]) T.at(0, 0, 0, ry, () => tiled(T, at, { lo: () => -w / 2 + 0.14, hi: () => w / 2 - 0.14, n: D, step, r, rows: 5 }));
  ridge(T, [-1, -0.6, -0.2, 0.2, 0.6, 1].map((e) => [e * (w / 2 - 0.1), y + h + sag(e * w / 2) * 0.4 - 0.05, 0]), { h: 0.62, w: 0.42, face: [0.66, 0.66] });
  for (const s of [-1, 1]) { const x = s * (w / 2 - 0.45); for (const e of [-1, 1]) { const n = 6; for (let i = 0; i < n; i++) { const t0 = D * i / n, t1 = D * (i + 1) / n, a = [y + rise(t0) + sag(x) * 0.9, -D + t0], b = [y + rise(t1) + sag(x) * 0.6, -D + t1], l = hypot(b[0] - a[0], b[1] - a[1]); k.add(thin(0.13, 0.42, l + 0.05), POST, WOOD, x, (a[0] + b[0]) / 2 - 0.46, e * (a[1] + b[1]) / 2, { rx: e * -Math.atan2(b[0] - a[0], b[1] - a[1]), g: 2 }); } }
    // the pendant under the point of the gable, and the white wall behind it
    k.add(box(0.12, 0.95, 0.62, 0.05), POST, WOOD, x + s * 0.06, y + h - 0.95, 0); k.add(box(0.13, 0.42, 1.05, 0.05), POST, WOOD, x + s * 0.06, y + h - 0.82, 0);
    if (wall) { const X = s * (w / 2 - 1.15), sh = new THREE.Shape([[-D * 0.72, 0], [D * 0.72, 0], [0, h * 0.84]].map(([a, b]) => new THREE.Vector2(a, b))), q = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); q.deleteAttribute('uv'); k.add(q.rotateY(PI / 2), WHITE, FLAT, X - 0.1, y + 0.15, 0); k.add(thin(0.3, 0.32, d * 0.74), POST, WOOD, X, y + 0.25, 0); k.add(thin(0.3, h * 0.66, 0.30), POST, WOOD, X, y + h * 0.38, 0, { g: 1 }); } }
  // what one sees of it from below
  for (const e of [-1, 1]) for (let i = 0; i < Math.round(w / 0.62); i++) k.add(thin(0.14, 0.16, D * 1.02), 0x7d6350, WOOD, -w / 2 + 0.5 + i * 0.62, y + h * 0.40 - 0.24, e * D / 2, { rx: e * Math.atan2(h * 0.86, D), g: 2 });
}
export const templeGate = () => once('temple gate', () => {
  const g = new THREE.Group(), k = new Kit(11), T = new Tiles(), W2 = 2.75, H = 5.3;
  k.add(box(8.6, 0.34, 5.0, 0.05), STONE, FLAT, 0, 0.17, 0.2, { v: 0.1 }); k.add(box(6.6, 0.18, 0.9, 0.04), STONE, FLAT, 0, 0.09, -2.7); for (const s of [-1, 1]) {
    k.add(box(0.62, H, 0.78, 0.05), POST, WOOD, s * W2, 0.34 + H / 2, -0.35, { g: 1 }); k.add(box(0.95, 0.30, 1.1, 0.06), STONE, FLAT, s * W2, 0.46, -0.35); k.add(box(0.46, H - 0.4, 0.46, 0.04), POST, WOOD, s * W2, 0.34 + H / 2 - 0.2, 1.75, { g: 1 }); k.add(box(0.75, 0.26, 0.75, 0.05), STONE, FLAT, s * W2, 0.44, 1.75);
    for (const y of [2.1, 4.5]) k.add(box(0.20, 0.36, 2.5, 0.03), POST, WOOD, s * W2, y, 0.7, { g: 2 }); k.add(box(0.36, 0.42, 4.3, 0.05), POST, WOOD, s * W2, H + 0.30, 0.1, { g: 2 });      // (the arms that carry the eaves)
    // a leaf of the door, open, its planks, its bands and its rivets
    k.at(s * (W2 - 0.28), 0.5, 0.0, { ry: s * -1.32 }, () => { const w = 2.3, h = 4.1; for (let i = 0; i < 6; i++) k.add(thin(w / 6 - 0.02, h, 0.12), 0x6e4e3a, WOOD, s * -(i + 0.5) * w / 6, h / 2, 0, { v: 0.2, g: 1 }); for (const y of [0.4, 2.0, 3.7]) { k.add(thin(w, 0.26, 0.18), 0x553b2c, WOOD, s * -w / 2, y, 0); for (let i = 0; i < 7; i++) k.add(box(0.11, 0.11, 0.24, 0.05), 0x3a4a44, METAL, s * -(0.2 + i * 0.32), y, 0); } });
    // the low wall that joins it to the long one
    k.add(thin(1.5, 3.2, 0.5), CREAM, FLAT, s * (W2 + 1.05), 1.9, 0.0); k.add(thin(1.5, 0.22, 0.62), POST, WOOD, s * (W2 + 1.05), 3.4, 0); k.add(thin(1.5, 0.8, 0.66), BOARD, WOOD, s * (W2 + 1.05), 1.0, 0); }
  k.add(box(W2 * 2 + 2.0, 0.62, 0.62, 0.05), POST, WOOD, 0, 0.34 + H - 0.1, -0.35, { g: 0 }); k.add(box(W2 * 2 + 0.6, 0.30, 0.34, 0.04), POST, WOOD, 0, H - 0.75, -0.35, { g: 0 }); k.add(box(W2 * 2 + 0.8, 0.36, 0.36, 0.04), POST, WOOD, 0, H + 0.1, 1.75, { g: 0 }); k.add(box(0.5, 0.75, 0.24, 0.05), POST, WOOD, 0, H + 0.25, -0.4);
  // the board with its name; a lantern of iron
  k.add(box(2.1, 0.86, 0.14, 0.03), 0x2f2722, FLAT, 0, H - 0.18, -0.78, { rx: 0.10 }); for (const [x, y, w, h] of [[-0.9, 0, 0.06, 0.86], [0.9, 0, 0.06, 0.86], [0, 0.38, 2.1, 0.06], [0, -0.38, 2.1, 0.06]]) k.add(thin(w, h, 0.18), 0xb8924a, METAL, x * 1.12, H - 0.18 + y, -0.79, { rx: 0.10 });
  gableRoof(T, k, { w: 9.0, d: 6.4, y: H + 0.62, h: 2.45 }); g.add(old(k, 0.8, 'temple gate'), T.mesh('temple gate tiles')); g.name = 'temple gate'; g.userData.board = [0, H - 0.18, -0.87]; return g; });

// ---------------------------------------------------------------- the hall: a hipped roof with gables on it, its eaves turned up at the corners
export const templeHall = () => once('temple hall', () => {
  const g = new THREE.Group(), k = new Kit(13), T = new Tiles(), X = HALL.w / 2, Z = HALL.d / 2, E = 6.4, IN = 4.0, RX = X - IN + 0.95, BASE = 1.15, w = 7.4, d = 6.0;      // (IN: how far in from the eave the gable stands; RX: half the ridge)
  const rise = (t) => 0.50 * t + 0.0435 * t * t, lift = (a, A, t) => 0.95 * max(0, (abs(a) - A * 0.42) / (A * 0.58)) ** 3 * max(0, 1 - t / 6) ** 2, y = (a, A, t) => E + rise(t) + lift(a, A, t);
  // front and back up to the ridge, both ends up to their gable
  for (const ry of [0, PI]) T.at(0, 0, 0, ry, () => tiled(T, (u, t) => [u, y(u, X, t), -Z + t], { lo: (t) => t < IN ? -X + t : -RX, hi: (t) => t < IN ? X - t : RX, n: Z, step: 0.62, r: 0.17, rows: 9 }));
  for (const ry of [PI / 2, -PI / 2]) T.at(0, 0, 0, ry, () => tiled(T, (u, t) => [u, y(u, Z, t), -X + t], { lo: (t) => -Z + t, hi: (t) => Z - t, n: IN, step: 0.62, r: 0.17, rows: 4 }));
  // the two upper corners of the great slopes, over the gables, that no row reaches from the eave
  for (const ry of [0, PI]) T.at(0, 0, 0, ry, () => { for (const s of [-1, 1]) { const a = s > 0 ? X - IN - 0.1 : -RX, b = s > 0 ? RX : -(X - IN) + 0.1; tiled(T, (u, t) => [u, y(u, X, t + IN), -Z + IN + t], { lo: () => a, hi: () => b, n: Z - IN, step: 0.52, r: 0.17, rows: 6 }); } });
  const R0 = E + rise(Z); ridge(T, [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((e) => [e * (RX - 0.1), R0 + 0.26 * abs(e) ** 3, 0]), { h: 1.05, w: 0.62, face: [0.92, 0.92] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    ridge(T, [0.15, 0.8, 1.6, 2.5, 3.3, IN + 0.1].map((t) => [sx * (X - t), y(X, X, t) + 0.10 - (t < 0.5 ? 0.04 : 0), sz * (Z - t)]), { h: 0.42, w: 0.40, face: [0.72, 0] });      // (down the hips)
    ridge(T, [IN + 0.3, IN + 1.7, IN + 3.2, Z - 0.4].map((t) => [sx * (RX - 0.62), y(0, X, t) + 0.12, sz * (Z - t)]), { h: 0.40, w: 0.38, face: [0.66, 0] }); }      // (and down the verges)
  // the gables: lattice before white plaster, wide boards along the slope, the pendant
  for (const s of [-1, 1]) { const x = s * (X - IN - 0.25), y0 = E + rise(IN) + 0.1, sh = new THREE.Shape([[-(Z - IN), 0], [Z - IN, 0], ...[0.75, 0.5, 0.25, 0].map((e) => [(Z - IN) * e, rise(Z - (Z - IN) * e) - rise(IN) - 0.25]), ...[0.25, 0.5, 0.75].map((e) => [-(Z - IN) * e, rise(Z - (Z - IN) * e) - rise(IN) - 0.25])].map(([a, b]) => new THREE.Vector2(a, b))), q = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }); q.deleteAttribute('uv'); k.add(q.rotateY(PI / 2), WHITE, FLAT, x - 0.12, y0, 0);
    for (let i = -8; i <= 8; i++) { const z = i * 0.52, h = rise(Z - abs(z)) - rise(IN) - 0.5; if (h > 0.3) k.add(thin(0.12, h, 0.14), POST, WOOD, x + s * 0.2, y0 + h / 2, z, { g: 1 }); } for (let j = 1; j < 9; j++) { const h = j * 0.52; let z = 0; while (z < Z - IN && rise(Z - z) - rise(IN) - 0.4 > h) z += 0.05; if (z > 0.4) k.add(thin(0.10, 0.12, z * 2), POST, WOOD, x + s * 0.22, y0 + h, 0, { g: 2 }); }
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const t0 = IN - 0.2 + (Z - IN + 0.2) * i / 7, t1 = IN - 0.2 + (Z - IN + 0.2) * (i + 1) / 7, a = E + rise(t0), b = E + rise(t1); k.add(thin(0.16, 0.62, hypot(b - a, t1 - t0) + 0.06), POST, WOOD, s * (RX - 0.18), (a + b) / 2 - 0.42, e * -(Z - (t0 + t1) / 2), { rx: e * Math.atan2(b - a, t1 - t0) * -1, g: 2 }); } k.add(box(0.16, 1.5, 0.9, 0.08), POST, WOOD, s * (RX - 0.05), R0 - 1.35, 0); k.add(box(0.17, 0.6, 1.6, 0.08), POST, WOOD, s * (RX - 0.05), R0 - 1.15, 0); }
  // under the eaves: rafters all round, a beam, brackets on the posts
  for (const [n, A, ry] of [[36, X, 0], [36, X, PI], [30, Z, PI / 2], [30, Z, -PI / 2]]) k.at(0, 0, 0, { ry }, () => { const D = A === X ? Z : X; for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * 2 * (A - 0.35); const l = min(3.4, A - abs(u)); if (l > 0.5) k.add(thin(0.15, 0.18, l), 0x8a6e58, WOOD, u, E - 0.20 + l * 0.24 + lift(u, A, 0) * 0.8, -D + 0.05 + l / 2, { rx: -0.46, g: 2 }); } k.add(thin(A * 2 - 0.4, 0.2, 0.26), POST, WOOD, 0, E - 0.10, -D + 0.32); });
  front(k, () => k.add(thin(w * 2 + 2.6, 0.12, d * 2 + 2.6), 0x6f5846, WOOD, 0, E + 1.15, 0));
  // the platform, the veranda with its rail, posts, white paper behind lattice, plaster above; the steps, the box for coins, the thick rope of the gong
  front(k, () => { k.add(box(w * 2 + 3.4, 0.5, d * 2 + 3.4, 0.05), STONE, FLAT, 0, 0.25, 0, { v: 0.1 }); k.add(box(w * 2 + 2.6, 0.22, d * 2 + 2.6, 0.03), 0x9a7a5c, WOOD, 0, BASE, 0); k.add(thin(w * 2 - 0.2, E - BASE + 0.8, d * 2 - 0.2), WHITE, FLAT, 0, (E + BASE + 0.8) / 2, 0); });
  for (const [n, A, ry, D] of [[5, w, 0, d], [5, w, PI, d], [4, d, PI / 2, w], [4, d, -PI / 2, w]]) k.at(0, 0, 0, { ry }, () => { const s = A * 2 / n; for (let i = 0; i <= n; i++) { k.add(box(0.44, E - BASE + 0.9, 0.44, 0.06), POST, WOOD, -A + i * s, (E + BASE + 0.9) / 2, -D, { g: 1 }); k.add(box(1.3, 0.34, 0.5, 0.05), POST, WOOD, -A + i * s, E + 0.45, -D - 0.1); }
    for (const y of [BASE + 0.35, E - 1.35, E + 0.1]) k.add(thin(A * 2, 0.26, 0.34), POST, WOOD, 0, y, -D - 0.05, { g: 0 });
    for (let i = 0; i < n; i++) { const x = -A + (i + 0.5) * s, y0 = BASE + 0.48, h = E - 1.95 - BASE; k.add(thin(s - 0.44, h, 0.06), 0xfaf4e4, FLAT, x, y0 + h / 2, -D - 0.02); for (let j = 0; j <= 8; j++) k.add(thin(0.06, h, 0.08), 0x6e4e3a, WOOD, x + (j / 8 - 0.5) * (s - 0.5), y0 + h / 2, -D - 0.08, { g: 1 }); for (let j = 0; j <= 4; j++) k.add(thin(s - 0.44, 0.07, 0.08), 0x6e4e3a, WOOD, x, y0 + h * j / 4, -D - 0.08); } });
  for (const [n, A, ry, D] of [[9, w + 1.2, 0, d + 1.2], [7, d + 1.2, PI / 2, w + 1.2], [7, d + 1.2, -PI / 2, w + 1.2]]) k.at(0, 0, 0, { ry }, () => { for (let i = 0; i <= n; i++) { const x = -A + i * 2 * A / n; if (!ry && abs(x) < 2.3) continue; k.add(box(0.16, 0.95, 0.16, 0.03), POST, WOOD, x, BASE + 0.52, -D); } for (const y of [0.42, 0.90]) if (ry) k.add(thin(A * 2, 0.11, 0.11), POST, WOOD, 0, BASE + y, -D); else for (const s of [-1, 1]) k.add(thin(A - 2.4, 0.11, 0.11), POST, WOOD, s * (A + 2.4) / 2, BASE + y, -D); });
  for (let i = 0; i < 4; i++) k.add(box(4.4, 0.28, 0.62, 0.03), 0xa58666, WOOD, 0, 0.14 + i * 0.29, -d - 1.5 - (3 - i) * 0.56); k.add(box(1.9, 0.75, 0.8, 0.04), 0x6e4e3a, WOOD, 0, BASE + 0.48, -d - 0.55); k.add(tube([[0, E - 0.2, -d - 0.7], [0.05, 4.4, -d - 0.75], [0, 2.7, -d - 0.7]], 0.13, 12, 8), 0xd8c49a, FLAT);
  g.add(old(k, 0.7, 'temple hall'), T.mesh('temple hall tiles')); g.name = 'temple hall'; return g; });

// ---------------------------------------------------------------- the bell
export const belfry = () => once('temple belfry', () => {
  const g = new THREE.Group(), k = new Kit(17), T = new Tiles(), H = 5.4, a = 2.35, b = 1.95; for (const [w, h, y] of [[7.0, 0.55, 0.27], [6.2, 0.55, 0.80]]) front(k, () => k.add(box(w, h, w, 0.06), STONE, FLAT, 0, y, 0, { v: 0.1 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { front(k, () => k.add(tube([[sx * a, 1.05, sz * a], [sx * b, 1.05 + H, sz * b]], 0.27, 2, 10), POST, WOOD, 0, 0, 0, { g: 1 })); k.add(box(0.9, 0.24, 0.9, 0.05), STONE, FLAT, sx * a, 1.16, sz * a); }
  for (const y of [2.4, 5.0, 6.3]) { const q = a - (a - b) * (y - 1.05) / H; for (const s of [-1, 1]) front(k, () => { k.add(box(q * 2 + 0.9, 0.34, 0.24, 0.03), POST, WOOD, 0, y, s * q, { g: 0 }); k.add(box(0.24, 0.34, q * 2 + 0.9, 0.03), POST, WOOD, s * q, y, 0, { g: 2 }); }); } k.add(box(0.4, 0.46, b * 2, 0.04), POST, WOOD, 0, 6.35, 0, { g: 2 });
  gableRoof(T, k, { w: 7.6, d: 7.0, y: 6.75, h: 2.7, bow: 0.42 });
  // the bell itself: bands round it, a row of knobs above them, the round spot where it is struck
  const c = 0x4f6f60; front(k, () => k.add(lathe([[0, 2.1], [0.45, 2.08], [0.74, 1.94], [0.86, 1.70], [0.90, 1.2], [0.94, 0.5], [1.02, 0.10], [1.04, 0]], 24), c, METAL, 0, 3.0, 0)); for (const y of [0.32, 0.82, 1.32, 1.80]) k.add(lathe([[0.93, y - 0.05], [1.0, y], [0.93, y + 0.05]], 24), 0x5f8271, METAL, 0, 3.0, 0); for (let i = 0; i < 24; i++) for (const y of [1.46, 1.62]) k.add(box(0.09, 0.09, 0.09, 0.04), 0x5f8271, METAL, cos(i / 24 * TAU) * 0.90, 3.0 + y, sin(i / 24 * TAU) * 0.90); k.add(tube([[-0.22, 5.05, 0], [-0.2, 5.4, 0], [0, 5.55, 0], [0.2, 5.4, 0], [0.22, 5.05, 0]], 0.08, 14, 7), c, METAL); k.add(tube([[0, 5.5, 0], [0, 6.2, 0]], 0.06, 3, 6), 0x3a3f3d, METAL);
  g.add(old(k, 0.8, 'belfry'), T.mesh('belfry tiles'));
  const s = new THREE.Group(), q = new Kit(18); q.add(tube([[0, 0, -1.5], [0, 0, 1.5]], 0.17, 2, 10), 0xa98660, WOOD, 0, 0, 0, { g: 2 }); for (const z of [-0.9, 0.9]) q.add(tube([[0, 0.1, z], [0, 2.4, z]], 0.035, 3, 5), 0xd8c8a4, FLAT); const m = old(q, 0.4, 'the beam'); m.position.y = -2.4; s.position.set(0, 6.2, -2.95); s.add(m); g.add(s); s.name = 'beam on ropes'; g.name = 'belfry'; return g; });
