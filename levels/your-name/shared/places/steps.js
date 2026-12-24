// The long stairs of the last scene: narrow and steep, thirty-six steps between old walls, three red rails, a warm band of sun
// that crosses them slantwise because of the house on the right. Left of them, from the foot up: a white boarded house whose wall
// is cut off aslant along a pipe, a curtain of green, a wall of rough boulders on a skirting of old concrete. Right of them a dark
// parapet, a plastered house with its garden gate, higher up mossy blocks under trees. Above pale houses in the light; and whoever
// looks back from up there sees roofs, blue sheet iron and brown tiles, and the lane between them.
//
//   const hill = yield* steps(W, { x, z, ry, roofs: 18 }, seen);     x, z: the middle of the lowest step; ry: which way they climb (PI / 4: up the picture)
//       roofs: how many metres of low houses stand along the way before the foot, or [left, right] (0 none); they keep off the way and out of its pictures
//   hill = { at(left, into) -> { x, z }, HT, LEN }        metres to the left of the middle and into the picture; how high they end, how long they are
// In here everything stands in the stairs' own measure: x to the left as one looks up, y up, z into the hill.
import * as THREE from 'three';
import { mesh, Kit, craft, craftMat, box, once, METAL, PAINT as FLAT, tube, ball, glowTex } from 'models/core.js';
import * as M from 'models/plants.js';
import { crown, thrift } from 'models/crown.js';
import { rockFinish } from 'models/rocks.js';
import { carve, plane, facets } from 'models/carve.js';
import { makeUtilityPole, makeCornerMirror, makeHouse } from 'models/street.js';
import { rng, PI, TAU } from './land.js';
import { limb } from './shintai.js';
import { wires } from './city.js';
import { groundMat, PAINT } from '../engine/ground.js';

const N = 36, RISE = 0.40, TREAD = 0.62, HW = 4.2, HT = N * RISE, LEN = N * TREAD, on = (z) => Math.max(0, Math.min(HT, z / TREAD * RISE));
const G = 84, RED = 0xb4605e, IRON = 0x8a9096, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// a flat shape in (z, y) drawn out along x from x0 to x1
const slab = (pts, x0, x1) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(PI / 2).translate(x0, 0, 0); g.deleteAttribute('uv'); return g; };
// a lath, a pane, a line on a wall: the same box without its bevel (12 triangles instead of 44)
const thin = (w, h, d) => once(`steps thin${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`, () => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); return g; });
// what years of rain leave on plaster, concrete and boards: streaks that run down from every edge, blotches, a dark foot. k: how much
const aged = (k) => once('steps aged' + k, () => { const m = craftMat({ aged: k }), was = m.onBeforeCompile; m.customProgramCacheKey = () => 'craft aged' + k; m.onBeforeCompile = (s) => { was(s);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOld, vOldN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOld = position; vOldN = normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOld, vOldN;').replace('#include <roughnessmap_fragment>', `if (cK < 0.5) { float side = 1.0 - smoothstep(0.35, 0.8, abs(normalize(vOldN).y)); vec2 q = vec2(vOld.x + vOld.z, vOld.y);
      float run = cN(vec2(q.x * 2.1, q.y * 0.15)) * 0.62 + cN(vec2(q.x * 7.3, q.y * 0.32)) * 0.38, blot = cN(q * 0.5 + 7.0) * 0.6 + cN(q * 1.9) * 0.4, near = 1.0 - smoothstep(0.1, 0.5, fwidth(q.x) * 7.0);
      float d = side * (0.46 * smoothstep(0.50, 0.86, run) + 0.26 * smoothstep(0.46, 0.80, blot)) + (1.0 - side) * 0.20 * smoothstep(0.45, 0.8, cN(vOld.xz * 1.1));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.58, 0.50), d * ${k.toFixed(2)}); diffuseColor.rgb *= 1.0 + ${(k * 0.09).toFixed(3)} * near * (cN(q * vec2(16.0, 12.0)) - 0.5); }
      #include <roughnessmap_fragment>`); }; return m; });
const old = (k, amount = 1) => { const o = new THREE.Mesh(k, aged(amount)); o.castShadow = o.receiveShadow = true; return o; };

// ---------------------------------------------------------------- the stairs themselves
const PARA = 13.4;      // (how far into the hill the parapet runs; from there on a wall of blocks)
function flight() {
  const k = new Kit(9), r = rng(5), T = new THREE.Color(0xe6d6b8), C = new THREE.Color();
  for (let i = 0; i < N; i++) { const y = (i + 1) * RISE, z = i * TREAD, w = 0.92 + 0.12 * r(); k.add(thin(HW * 2, RISE + 0.1, 0.3), C.set(0xb2a48a).multiplyScalar(0.94 + 0.1 * r()).getHex(), FLAT, 0, y - RISE / 2 - 0.05, z + 0.17); k.add(box(HW * 2, 0.09, TREAD + 0.12, 0.02), C.copy(T).multiplyScalar(w).getHex(), FLAT, 0, y - 0.045, z + TREAD / 2 - 0.02, { v: 0.05 }); k.add(thin(HW * 2, 0.05, 0.09), 0xf8e8cc, FLAT, 0, y - 0.012, z + 0.02);
    for (let x = -HW + 0.5 + r() * 1.2; x < HW - 0.3; x += 1.25 + r() * 0.35) k.add(thin(0.035, RISE - 0.09, 0.03), 0x8c7c6c, FLAT, x, y - RISE / 2 - 0.06, z + 0.01); }      // (the joints between the blocks they are laid of)
  // what is under them
  k.add(slab([[0.3, -0.4], [LEN, HT - 0.5], [LEN + 14, HT - 0.5], [LEN + 14, -0.4]], -HW, HW), 0x8d8078, FLAT); k.add(box(HW * 2 + 1.2, 0.3, 15, 0.03), 0xd2c4a6, FLAT, 0, HT - 0.15, LEN + 7.5);
  // the kerb on the left; where the boulders begin it becomes a skirting as high as a man, stained, in pieces that step up
  for (let i = 0; i < 3; i++) { const a = i * BOLD / 3, b = (i + 1) * BOLD / 3 - 0.05; k.add(slab([[a, on(a) - 0.6], [a, on(a) + 0.62], [b, on(b) + 0.62], [b, on(b) - 0.6]], HW, HW + 0.55), 0xb5a78e, FLAT, 0, 0, 0, { v: 0.12 }); }
  for (let i = 0, n = 5; i < n; i++) { const L = LEN + 2.5 - BOLD, a = BOLD + i * L / n, b = BOLD + (i + 1) * L / n - 0.05, up = 1.75 + (i ? 0.25 * (i % 2) : -0.35); k.add(slab([[a, on(a) - 0.8], [a, on(a) + up], [b, on(b) + up], [b, on(b) - 0.8]], HW, HW + 0.9), 0x8b7c68, FLAT, 0, 0, 0, { v: 0.12 }); }
  // the parapet on the right: high, dark with age, in pieces that step up, a coping on each
  for (let i = 0; i < 3; i++) { const a = i * PARA / 3 - (i ? 0 : 0.7), b = (i + 1) * PARA / 3 - 0.04, up = 2.2 + 0.3 * (i % 2), y0 = on(a) + up, y1 = on(b) + up; k.add(slab([[a, -0.2], [a, y0], [b, y1], [b, -0.2]], -HW - 0.75, -HW - 0.02), 0x81766a, FLAT, 0, 0, 0, { v: 0.12 }); k.add(slab([[a - 0.06, y0], [a - 0.06, y0 + 0.16], [b, y1 + 0.16], [b, y1]], -HW - 0.85, -HW + 0.06), 0xaea08c, FLAT); }
  const o = old(k.geo(0, 1), 0.9); o.name = 'stairs'; return o;
}
// three rails: posts, a hand rail that turns down at both ends, two thinner bars below it; broken once, as they are
function rails() {
  const k = new Kit(10), top = 1.80, bars = [[top, 0.045], [1.16, 0.028], [0.54, 0.028]], parts = [[0.1, 7.6], [8.1, 15.2], [15.7, LEN + 1.6]], y = (z) => z < 0 ? 0 : on(z) + RISE * 0.5, post = once('steps post', () => { const g = new THREE.CylinderGeometry(0.034, 0.034, 1, 8); g.deleteAttribute('uv'); return g; });
  for (const x of [-HW + 0.30, 0, HW - 0.30]) for (const [a, b] of parts) {
    for (const [h, q] of bars) { const P = [[x, y(a) + (h === top ? 0.02 : h), a - (h === top ? 0.02 : 0)]]; if (h === top) P.push([x, y(a) + h * 0.86, a - 0.03], [x, y(a) + h + 0.02, a + 0.16]); const n = 4; for (let i = 1; i < n; i++) { const z = a + (b - a) * i / n; P.push([x, y(z) + h, z]); } if (h === top) P.push([x, y(b) + h, b - 0.16], [x, y(b) + h * 0.86, b + 0.03], [x, y(b), b + 0.02]); else P.push([x, y(b) + h, b]); k.add(tube(P, q, 34, 8), RED, FLAT, 0, 0, 0, { v: 0 }); }
    const n = Math.round((b - a) / 1.9); for (let i = 1; i < n; i++) { const z = a + (b - a) * i / n; k.add(post, 0xa85a58, FLAT, x, y(z) + top / 2, z, { sy: top, g: 1 }); k.add(thin(0.2, 0.05, 0.2), 0x8a8478, METAL, x, on(z) + RISE * 0.55, z); } }
  const o = craft(k.geo(0, 1)); o.name = 'stair rails'; o.castShadow = false; return o;
}

// ---------------------------------------------------------------- the left side, close by the steps
const BOLD = 8.9, ridge = (z) => Math.min(on(z) + 4.7, HT + 1.5);      // (where the boulders begin; how high they stand)
// one of them: split on every side and never worn round, about 2 across; one skin, light on the face it shows (-x or -z), moss and dark where it goes in between the others
const chunk = (n, low) => once('steps chunk' + n + !!low, () => { const r = rng(n * 53 + 7), pl = []; for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + 0.5) / 11, a = i * 2.39996 + r() * 1.3, q = Math.sqrt(1 - y * y), v = [Math.cos(a) * q, y + (r() - 0.5) * 0.5, Math.sin(a) * q], l = Math.hypot(...v), d = 0.70 + r() * 0.26; pl.push(plane(v, v.map(e => e / l * d))); }
  const g = carve((x, y, z) => { let d = -9; for (const q of pl) d = Math.max(d, q[0] * x + q[1] * y + q[2] * z - q[3]); return d + 0.07 * facets(x + n * 7, y, z, 0.8); }, [-1.25, -1.25, -1.25], [1.25, 1.25, 1.25], low ? 0.42 : 0.27, (p, m, wear) => { const f = Math.max(-m[0], -m[2], m[1] * 0.8), e = Math.max(0, Math.min(1, (f - 0.25) / 0.45)), b = Math.max(0, Math.min(1, (Math.max(-p[0], -p[2]) + 0.25) / 0.6)), k = (0.52 + 0.42 * e * (0.4 + 0.6 * b) + 0.06 * wear) * (0.95 + 0.08 * p[1]); return [k * (0.90 + 0.10 * e), k, k * (0.72 + 0.22 * e)]; }); g.deleteAttribute('uv'); return g; });
// the boulders: laid dry, fitted, no two alike, warm where the sun is on them; earth behind them
function boulders(low) {
  const k = new Kit(21), r = rng(77), TON = [0xb4aa8c, 0x9a9078, 0xc6bc9c, 0x8a8068, 0xa9a082, 0x928c74], dark = (x, y) => 0.80 + 0.26 * y;
  k.add(slab([[BOLD + 0.5, 0], [BOLD + 0.5, ridge(BOLD) - 0.4], [16.6, HT + 1.0], [LEN + 3, HT + 1.0], [LEN + 3, 0]], HW + 1.5, 14.6), 0x4c4a30, FLAT);
  // thrown in, the big ones first, small ones where the big ones leave room; u along the wall, y up
  const lay = (at, w, y0, y1, turn) => { const L = [], cell = new Map(), key = (u, y) => Math.floor(u / 1.5) + ',' + Math.floor(y / 1.5); for (let i = 0, n = Math.round(w * (low ? 90 : 170)); i < n; i++) { const R = 0.46 - 0.30 * Math.pow(i / n, 0.40) + 0.08 * r(), u = r() * w, lo = y0(u), hi = y1(u), y = lo + r() * (hi - lo); let ok = true; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (const [u1, y1, R1] of cell.get(key(u + a * 1.5, y + b * 1.5)) || []) if (Math.hypot(u - u1, (y - y1) * 1.22) < (R + R1) * 0.80) { ok = false; break; } if (!ok) continue; const c = key(u, y); if (!cell.has(c)) cell.set(c, []); cell.get(c).push([u, y, R]); L.push([u, y, R]); }
    for (const [u, y, R] of L) { const [x, z] = at(u), lean = (y - y0(u)) * 0.16 + r() * 0.05, q = 1.24 * R, d = 0.30 + R * 0.30, seg = low ? 9 : R > 0.42 ? 15 : 10; k.add(chunk(Math.floor(r() * 9), low || seg < 11), TON[Math.floor(r() * 6)], FLAT, x + (turn ? 0 : lean), y, z + (turn ? lean : 0), { sx: turn ? q : d, sy: q * 0.98, sz: turn ? d : q, [turn ? 'rz' : 'rx']: (r() - 0.5) * 0.8, tint: dark, v: 0.26 }); } };
  lay((u) => [HW + 1.16, BOLD + 0.2 + u], LEN + 2.6 - BOLD, (u) => on(BOLD + u) + 1.6, (u) => ridge(BOLD + u) - 0.1, false); lay((u) => [HW + 1.2 + u, BOLD + 0.3], 8.8, () => 4.6, () => ridge(BOLD) - 0.1, true);
  const o = new THREE.Mesh(k.geo(0, 1), once('steps boulders', () => rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { dust: 0x7f8850, dustK: 0.42, crack: 0x4a4238, bump: 0.7, size: 2.6, gain: 1.12, low: 1.2, joints: 0 }))); o.castShadow = o.receiveShadow = true; o.name = 'boulders'; return o;
}
// the green that hangs over them: masses of leaves along the ridge, trailing down here and there, and a whole curtain at the lower end
function hanging(low) {
  return once('steps hanging' + low, () => { const L = [], r = rng(52), S = (x, y, z, R) => { L.push([x, y, z, R]); };
    for (let z = BOLD + 0.6; z < LEN + 2; z += 0.95 + r() * 0.5) { const R = 0.62 + r() * 0.40; S(HW + 1.5 + r() * 0.5, ridge(z) + 0.05, z, R); if (r() < 0.45) { let y = ridge(z) - 0.7, q = R * 0.72; for (let n = 1 + Math.floor(r() * 3); n > 0; n--) { S(HW + 1.12 + r() * 0.15, y, z + (r() - 0.5) * 0.5, q); y -= q * 0.95; q *= 0.84; } } }
    for (let i = 0; i < 12; i++) { const f = i / 11, y = ridge(BOLD) + 0.5 - f * 5.0; S(HW + 2.05 + 0.30 * Math.sin(i * 2.1) - f * 0.5, y, BOLD - 0.1 + 0.30 * Math.cos(i * 1.7), 0.74 - 0.22 * Math.abs(f - 0.3) + r() * 0.15); }      // the curtain: it leaves the first stones by the steps bare
    for (let x = HW + 3.2; x < 14; x += 1.25) S(x, ridge(BOLD) + 0.25 - r() * 0.9, BOLD + 0.1, 0.75 + r() * 0.4);
    for (let z = BOLD + 1.4; z < LEN + 1; z += 0.8 + r() * 1.3) S(HW + 0.98 + r() * 0.1, on(z) + 1.7 + r() * (ridge(z) - on(z) - 2.4), z, 0.15 + 0.13 * r());      // (and what has seeded itself in the cracks)
    return crown(L, { seed: 5, leaf: low ? 0.6 : 0.42, light: low, span: [2.5, 3.5, 40], mid: (x, y, z) => [HW + 3, y - 1.5, z] }); });
}
// the green of an old lane: olive where the sun is on it, blue in its shade, never fresh paint
const GREEN = [0x55703a, 0x456035, 0x688444, 0x82964c], leaves = (sway) => M.leafMat(GREEN, 'fine', { seed: 5, wind: [sway, 1.6], near: true });
// a bush about as wide as a man is tall, loose, higher on one side
const shrub = (seed) => { const T = once('steps shrub' + seed, () => { const r = rng(seed * 71), L = [[0, 0.62, 0, 0.62]]; for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.42 + 0.40 * r(), y = 0.22 + r() * 0.95 * (1.25 - q); L.push([Math.cos(a) * q, y, Math.sin(a) * q, 0.26 + 0.20 * r()]); } return crown(L, { seed, leaf: 0.36, span: [1, 0.9, 1], mid: () => [0, 0.1, 0] }); }), g = new THREE.Group(), o = thrift(mesh(T.geo, leaves(0.03)), T.shade); o.name = 'shrub'; g.add(o); return g; };
// a tree seven metres high that nobody has cut: a leaning stem, a few boughs, the leaves in layers with the sky between them
const lane = (seed, far) => { const T = once('steps tree' + seed + !!far, () => { const r = rng(seed * 97), A = new M.Acc(), L = [], V = (...q) => new THREE.Vector3(...q), lean = r() * TAU, top = V(Math.cos(lean) * 0.5, 2.6, Math.sin(lean) * 0.5); limb(A, [V(0, -0.3, 0), V(Math.cos(lean) * 0.1, 1.2, Math.sin(lean) * 0.1), top], (t) => 0.24 * (1 - 0.35 * t) + 0.14 * Math.exp(-t * 9), { n: 9, per: 4, rib: 0.10, u: 2 });
    for (let i = 0; i < 17; i++) { const h = i / 16, a = i * 2.4 + r() * 0.6, q = 2.35 * Math.sqrt(Math.max(0.05, 1 - Math.pow(h * 1.25 - 0.42, 2) * 1.15)) * (0.62 + 0.38 * r()), e = V(top.x * 1.2 + Math.cos(a) * q, 3.1 + h * 3.6, top.z * 1.2 + Math.sin(a) * q); L.push([e.x, e.y, e.z, (0.86 + 0.42 * r()) * (1 - 0.25 * h)]); if (i % 2 === 0) limb(A, [top.clone().add(V(0, -0.3 + h, 0)), top.clone().lerp(e, 0.5).add(V(0, 0.25, 0)), e], (t) => 0.11 * (1 - 0.8 * t), { n: 5, per: 3, rib: 0, u: 1 }); } limb(A, [top, top.clone().add(V(0.1, 1.6, 0)), V(top.x * 1.2, 6.2, top.z * 1.2)], (t) => 0.17 * (1 - 0.8 * t), { n: 6, per: 3, rib: 0, u: 1 });
    const C = crown(L, { seed, leaf: far ? 0.8 : 0.5, light: far, span: [2.6, 2.4, 2.6], mid: () => [top.x, 3.6, top.z] }); return { wood: A.geo(), ...C }; }), g = new THREE.Group(), l = thrift(mesh(T.geo, leaves(0.06)), T.shade); l.name = 'crown'; g.add(mesh(T.wood, M.barkMat(0x8a7a6a)), l); g.name = 'tree'; return g; };
// the strip between the kerb and the white house: earth, a lattice fence in its shade; and on the house's wall the slanting edge with the pipe along it
function gap() {
  const k = new Kit(22), X = WHITE[0] - WHITE[2] / 2, z1 = WHITE[1] + WHITE[3] / 2; k.add(slab([[-0.1, 0], [-0.1, 0.35], [BOLD + 0.4, on(BOLD) + 0.5], [BOLD + 0.4, 0]], HW + 0.5, X + 0.1), 0x6f6248, FLAT);
  k.add(slab([[-0.1, 0], [2.3, 1.9], [z1 + 0.02, 8.1], [z1 + 0.02, 0]], X - 0.09, X + 0.02), 0x59606c, FLAT); for (let z = 2.6; z < z1; z += 1.35) k.add(thin(0.05, 7, 0.06), 0x474e5a, FLAT, X - 0.1, Math.min(1.9 + (z - 2.3) * 1.08, 8.0) - 3.52, z);
  k.add(tube([[X - 0.16, 9.5, z1 - 0.12], [X - 0.16, 8.5, z1 - 0.12], [X - 0.16, 8.12, z1 - 0.24], [X - 0.16, 7.7, z1 - 0.62], [X - 0.16, 5.05, 5.2], [X - 0.16, 2.05, 2.42], [X - 0.16, 1.7, 2.22], [X - 0.16, 0.2, 2.2]], 0.085, 48, 8), 0xc9ccca, METAL); for (const z of [3.2, 5.2, 7.2]) k.add(box(0.2, 0.16, 0.12, 0.02), 0x9aa0a4, METAL, X - 0.13, 2.05 + (z - 2.42) * 1.08, z);
  for (let z = 3.0; z < BOLD - 0.2; z += 0.34) for (const s of [-1, 1]) k.add(thin(0.035, 1.75, 0.05), 0x4d7288, METAL, HW + 1.55, on(z) + 1.25, z, { rx: s * 0.62 }); for (let z = 3.0; z < BOLD; z += 1.9) k.add(thin(0.1, 1.9, 0.1), 0x3e5c74, METAL, HW + 1.55, on(z) + 1.2, z);
  const o = old(k.geo(0, 1), 0.8); o.name = 'by the white house'; return o;
}

// ---------------------------------------------------------------- the slope further out, in steps of its own; and the wall of blocks on the right, higher up
const WHITE = [10.5, 3.9, 7.2, 8.2], OUT = 14.6, TERRACE = { left: [[2.4, 0, 5.2], [10.4, 5.2, 10.2], [18.6, 10.2, HT]], right: [[14.8, 0, 10.6], [20.6, 10.6, HT]] };      // (WHITE: the boarded house: its middle, x and z, how wide, how deep)
function walls() {
  const k = new Kit(12), r = rng(31), TON = [0xb09a86, 0x9d8875, 0xc2ad98, 0x8d7c6d, 0xa79c8a], MOSS = [0x7f8272, 0x6d7266, 0x8d8c7a, 0x747a5e, 0x93907f];
  const blocks = (x0, x1, z, y0, y1) => { k.add(box(x1 - x0, y1 - y0, 0.5, 0.02), 0x5f554d, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.42); const h = 0.86; for (let y = y0, j = 0; y < y1 - 0.2; y += h, j++) for (let x = x0 + (j % 2 ? -0.5 : 0); x < x1; x += 1.28) { const a = Math.max(x0, x), b = Math.min(x1, x + 1.22); if (b - a < 0.2) continue; k.add(box(b - a, Math.min(h, y1 - y) - 0.06, 0.5, 0.06), TON[Math.floor(r() * 5)], FLAT, (a + b) / 2, y + Math.min(h, y1 - y) / 2, z + r() * 0.05 + (y - y0) * 0.05, { v: 0.16 }); } };
  const plain = (x0, x1, z, y0, y1, c) => { k.add(box(x1 - x0, y1 - y0, 0.6, 0.02), c, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.3, { v: 0.08 }); for (let x = x0 + 3; x < x1; x += 3) k.add(thin(0.05, y1 - y0, 0.05), 0x8f857c, FLAT, x, (y0 + y1) / 2, z); k.add(box(x1 - x0 + 0.1, 0.22, 0.8, 0.03), 0xd6cabb, FLAT, (x0 + x1) / 2, y1 + 0.05, z + 0.3); };
  const F = 30; { const [a, b, c] = TERRACE.left; blocks(OUT, F, a[0], a[1], a[2]); plain(OUT, G, b[0], b[1], b[2], 0xb3a698); plain(OUT, G, c[0], c[1], c[2], 0xbfb2a4); } { const [a, b] = TERRACE.right; blocks(-F, -14, a[0], a[1], a[2]); plain(-G, -F, a[0], a[1], a[2], 0xa99c8e); plain(F, G, TERRACE.left[0][0], 0, 5.2, 0xa99c8e); plain(-G, -14, b[0], b[1], b[2], 0xb9ad9f); }
  // the blocks along the steps, as high as two men, dark in their own shade; earth behind them
  const up = (z) => on(z) + 2.75, X = -HW - 0.36, h = 0.50; k.add(slab([[PARA + 0.1, 0], [PARA + 0.1, up(PARA) - 0.1], [LEN, up(LEN) - 0.1], [LEN + 2.6, up(LEN) - 0.1], [LEN + 2.6, 0]], -13.9, X - 0.2), 0x474a3e, FLAT);
  for (let y = 7.5, j = 0; y < HT + 2.7; y += h, j++) for (let z = PARA + (j % 2 ? -0.55 : 0); z < LEN + 2.5; z += 1.12) { const a = Math.max(PARA, z), b = Math.min(LEN + 2.6, z + 1.08), m = (a + b) / 2; if (b - a < 0.2 || y + h < on(m) - 0.2 || y > up(m) - 0.12) continue; k.add(box(0.42, h - 0.05, b - a, 0.05), MOSS[Math.floor(r() * 5)], FLAT, X - 0.06 - r() * 0.05 - (y - on(m)) * 0.03, y + h / 2, m, { v: 0.22 }); }
  k.add(slab([[PARA - 0.05, up(PARA) - 0.05], [PARA - 0.05, up(PARA) + 0.17], [LEN, up(LEN) + 0.17], [LEN + 2.7, up(LEN) + 0.17], [LEN + 2.7, up(LEN) - 0.05], [LEN, up(LEN) - 0.05]], X - 0.75, X + 0.22), 0x9a9684, FLAT); k.add(box(1.0, up(PARA) + 0.9, 0.9, 0.05), 0xb2a994, FLAT, X - 0.18, (up(PARA) + 0.9) / 2, PARA - 0.2); k.add(box(1.25, 0.16, 1.15, 0.03), 0xc6bda6, FLAT, X - 0.18, up(PARA) + 0.95, PARA - 0.2);
  // a net fence along the upper edges
  for (const [x0, x1, z, y] of [[OUT, 40, 18.9, HT], [-40, -14, 20.9, HT], [OUT, 30, 10.8, 10.2]]) { for (const h of [0.5, 1.0, 1.7]) k.add(thin(x1 - x0, 0.06, 0.06), IRON, METAL, (x0 + x1) / 2, y + h, z); for (let x = x0; x < x1; x += 2.2) k.add(thin(0.08, 1.8, 0.08), IRON, METAL, x, y + 0.9, z); }
  const o = old(k.geo(0, 1), 0.9); o.name = 'stair walls'; return o;
}
// the garden gate of the plastered house: a post of crumbling plaster, a wall with a cap of tiles, a small roof over the door; a round lamp
function gate() {
  const k = new Kit(24), x = -HW - 2.0, z = -2.9, CAP = 0x75808a; k.add(box(1.25, 4.0, 1.1, 0.06), 0xe9d6a4, FLAT, x, 2.0, z); k.add(box(1.5, 0.22, 1.35, 0.04), 0xcfc3a4, FLAT, x, 4.05, z); k.add(box(1.4, 0.5, 1.25, 0.05), 0x9a8f7c, FLAT, x, 0.25, z);
  // where the plaster has come off, in flakes with torn edges, the wall under it shows
  const flake = (n, w, h) => once(`steps flake${n}`, () => { const r = rng(n * 13 + 1), P = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, q = 0.62 + 0.38 * r(); return new THREE.Vector2(Math.cos(a) * w * q, Math.sin(a) * h * q); }), g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 0.02, bevelEnabled: false }); g.deleteAttribute('uv'); return g; });
  [[-0.34, 0.95, 0.24, 0.46], [0.36, 2.75, 0.20, 0.52], [0.10, 0.62, 0.34, 0.20]].forEach(([a, b, w, h], i) => { for (const e of [0, 1]) k.add(flake(i, w * (e ? 0.84 : 1), h * (e ? 0.84 : 1)), e ? 0xc4b28a : 0xdac999, FLAT, x + a, b, z - 0.565 - e * 0.012); k.add(flake(i + 4, w, h), 0xcbb98f, FLAT, x - 0.64, b + 0.4, z + a * 0.8, { ry: PI / 2 }); });
  const roof = (x0, x1, y, w, th) => { const L = x1 - x0, m = (x0 + x1) / 2; for (const s of [-1, 1]) { k.add(box(L, th, w, 0.02), CAP, FLAT, m, y - w * 0.18, z + s * w * 0.42, { rx: s * 0.46 }); for (let i = 0; i * 0.42 < L; i++) k.add(thin(0.13, 0.07, w), 0x8a959e, FLAT, x0 + 0.1 + i * 0.42, y - w * 0.18 + th * 0.7, z + s * w * 0.42, { rx: s * 0.46 }); } k.add(box(L + 0.12, 0.2, 0.26, 0.05), 0x5f6a74, FLAT, m, y + 0.08, z); };
  k.add(box(4.2, 2.1, 0.4, 0.02), 0xe4dcc8, FLAT, x - 6.9, 1.05, z); roof(x - 9.1, x - 4.75, 2.42, 0.5, 0.08); for (const q of [-4.5, -1.5]) k.add(box(0.26, 3.1, 0.26, 0.03), 0x7a5a42, FLAT, x + q, 1.55, z); k.add(box(3.6, 0.24, 0.3, 0.03), 0x7a5a42, FLAT, x - 3.0, 2.95, z); roof(x - 5.1, x - 0.85, 3.72, 1.15, 0.12); k.add(box(2.7, 2.8, 0.1, 0.02), 0x8d6d50, FLAT, x - 3.0, 1.4, z + 0.05); for (let i = 0; i < 8; i++) k.add(thin(0.04, 2.8, 0.05), 0x5f4634, FLAT, x - 4.2 + i * 0.345, 1.4, z - 0.02);
  k.add(tube([[x + 1.15, 0, z - 1.0], [x + 1.15, 1.7, z - 1.0]], 0.05, 4, 6), 0x6a6f72, METAL); k.add(ball(14), 0xf6efdc, FLAT, x + 1.15, 1.95, z - 1.0, { s: 0.30 }); k.add(new THREE.CylinderGeometry(0.16, 0.12, 0.12, 10), 0x6a6f72, METAL, x + 1.15, 1.68, z - 1.0);
  const o = old(k.geo(0.15, 1), 1); o.name = 'garden gate'; return o;
}

// ---------------------------------------------------------------- a house as they stand there: a plain box with boards or plaster, a gutter, a pipe, windows with a sill and a hood
// w wide, d deep, h high; roof: flat, gable (its ridge along x). wins: [side f(ront) l(eft) r(ight), along, up, wide, high, kind]
export function home({ w = 8, d = 8, h = 8, tone = 0xc8ccc4, trim = 0xf0ece2, roof = 'flat', tile = 0x6a7686, boards = 0, joints = 0, wins = [], pipe = [], box: units = [], seed = 1 }) {
  return once('steps home' + JSON.stringify([w, d, h, tone, trim, roof, tile, boards, joints, wins, pipe, units]), () => {
    const k = new Kit(seed), c = new THREE.Color(tone), dark = c.clone().multiplyScalar(0.80).getHex(), lap = c.clone().multiplyScalar(0.62).getHex(); k.add(box(w, h, d, 0.03), tone, FLAT, 0, h / 2, 0, { v: 0 });
    if (boards) for (let y = 0.4; y < h - 0.1; y += boards) { k.add(thin(w + 0.05, 0.04, 0.05), lap, FLAT, 0, y, -d / 2 - 0.01, { v: 0.1 }); for (const s of [-1, 1]) k.add(thin(0.05, 0.04, d + 0.05), lap, FLAT, s * (w / 2 + 0.01), y, 0, { v: 0.1 }); }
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
    const o = old(k.geo(0.18, 2.5), 0.75); o.name = 'house'; return o; }).clone();
}

// the low houses before the foot: [x, z, wide, deep, high, wall, roof, seed]; small, close, no two roofs alike
const ROOFS = [0x5f8fa6, 0xa8674a, 0x6b7886, 0x7da2ae, 0x8a5a44, 0x55616e, 0xb87a52], WALLS = [0xe6e2d8, 0xd2c6b0, 0xc3cfd2, 0xe9dcc2, 0xb9c4bc, 0xd9d4cc];
const lowHouse = (i, w, d, h) => home({ w, d, h, tone: WALLS[i % 6], roof: i % 5 === 3 ? 'flat' : 'gable', tile: ROOFS[i % 7], boards: i % 2 ? 0.62 : 0, wins: [['f', -w * 0.24, h - 1.7, 1.9, 1.4], ['f', w * 0.24, h - 1.7, 1.5, 1.4], ['f', w * 0.1, 1.5, 2.2, 1.7], [i % 4 < 2 ? 'l' : 'r', 0, h - 1.7, 1.6, 1.4]], seed: 40 + i });

export function* steps(W, { x: X, z: Z, ry = PI / 4, roofs = 18 }, seen = []) {
  const [back, backR = back] = [].concat(roofs);
  const s = Math.sin(ry), c = Math.cos(ry), at = (l, i) => ({ x: X + c * l + s * i, z: Z - s * l + c * i }), put = (o, l, y, i, r = 0, wet = true) => { const p = at(l, i); W.add(o, p.x, p.z, { y, ry: ry + r }); if (wet) seen.push(o); return o; }, spot = (l, y, i, r = 0, k = 1) => { const p = at(l, i); return [p.x, y, p.z, ry + r, k]; }, many = (o, list, wet = true) => { const m = W.many(o, list.map(a => spot(...a))); if (m && wet) seen.push(...m); };      // (wet: it shows in the wet street; what stands high up does not, and is not drawn twice)
  put(flight(), 0, 0, 0); put(rails(), 0, 0, 0); yield; put(walls(), 0, 0, 0, 0, false); put(gap(), 0, 0, 0); yield; put(boulders(W.low), 0, 0, 0, 0, false); yield; { const H = hanging(W.low), o = thrift(mesh(H.geo, leaves(0.05)), H.shade); o.name = 'hanging green'; put(o, 0, 0, 0, 0, false); } yield;
  // the ground of every terrace, and of the hill's top
  const lawn = groundMat(PAINT.grass, { colour: 0x7c9a4c }); for (const [l0, l1, y, i0, i1] of [[OUT, G, 5.2, 2.7, 10.8], [OUT, G, 10.2, 10.9, 19], [-G, -14, 10.6, 15.2, 21], [HW + 1.6, OUT + 0.1, HT + 1.02, 16.4, LEN + 3], [-14, -HW - 0.8, HT + 2.68, LEN, LEN + 2.6], [HW + 0.5, G, HT, 18.9, 90], [-G, -HW - 0.5, HT, 20.9, 90]]) { const g = mesh(new THREE.PlaneGeometry(l1 - l0, i1 - i0).rotateX(-PI / 2), lawn, 0, 0, 0, false); g.name = 'hill'; const p = at((l0 + l1) / 2, (i0 + i1) / 2); W.add(g, p.x, p.z, { y: y - 0.02, ry }); }
  for (const [l0, l1, i0, y0, i1, y1] of [[HW + 1.9, OUT + 0.02, BOLD + 0.45, ridge(BOLD) - 0.36, 16.6, HT + 1.04], [-13.92, -HW - 0.85, PARA + 0.12, on(PARA) + 2.70, LEN, HT + 2.70]]) { const g = new THREE.PlaneGeometry(l1 - l0, Math.hypot(i1 - i0, y1 - y0)).rotateX(-PI / 2 - Math.atan2(y1 - y0, i1 - i0)), p = at((l0 + l1) / 2, (i0 + i1) / 2), o = mesh(g, lawn, 0, 0, 0, false); o.name = 'hill'; o.receiveShadow = true; W.add(o, p.x, p.z, { y: (y0 + y1) / 2, ry }); }
  { const g = mesh(new THREE.PlaneGeometry(HW * 2 + 1, 56).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 1 }), 0, 0, 0, false), p = at(0, LEN + 42); g.name = 'hill path'; W.add(g, p.x, p.z, { y: HT - 0.01, ry }); } yield;

  // ---- at the foot. The plastered house on the right is what throws the slanting shadow; on the left the white one, boards from top to bottom
  put(home({ w: 9.6, d: 15, h: 11.4, tone: 0xded8cc, trim: 0xe9e4d8, joints: 2.7, wins: [['f', -2.4, 8.3, 1.9, 2.0], ['f', 2.6, 9.0, 0.9, 0.9], ['l', -4.4, 8.4, 1.6, 1.6], ['f', -2.8, 2.8, 1.7, 1.8, 'bars']], pipe: [[4.72, -7.67], [-4.72, -7.67]], box: [[1.2, 5.6]], seed: 3 }), -HW - 6.0, 0, 5.7); put(gate(), 0, 0, 0);
  put(home({ w: WHITE[2], d: WHITE[3], h: 9.6, tone: 0xeeede6, trim: 0xf8f6ee, roof: 'gable', tile: 0x6d8fa2, boards: 0.36, wins: [['f', 1.4, 7.2, 2.4, 1.6, 'bars'], ['f', -2.2, 7.2, 1.1, 1.4], ['f', 0.8, 2.6, 2.6, 1.8, 'bars'], ['r', -2.2, 7.6, 1.0, 1.2]], pipe: [[-3.45, -4.2]], seed: 5 }), WHITE[0], 0, WHITE[1]); yield;
  put(home({ w: 10.5, d: 8, h: 6.9, tone: 0xb9c6cc, trim: 0xf2efe8, roof: 'gable', tile: 0x5d6f86, boards: 0.36, wins: [['f', -2.6, 5.0, 2.6, 1.7, 'bars'], ['f', 2.4, 5.0, 1.7, 1.5], ['f', 2.6, 1.9, 2.4, 2.0], ['l', 0, 5, 1.5, 1.4]], pipe: [[5.2, -4.2]], seed: 4 }), -21.6, 0, 6.6);
  put(home({ w: 10, d: 8, h: 6.6, tone: 0xe9dfcc, trim: 0xf6f2e8, roof: 'gable', tile: 0x8f5f4c, boards: 0.36, wins: [['f', 2.2, 4.8, 2.6, 1.7, 'bars'], ['f', -2.6, 4.8, 1.7, 1.5], ['f', -2, 1.9, 2.4, 2.0]], pipe: [[-4.9, -4.2]], seed: 6 }), 22.4, 0, 3.4); yield;
  put(home({ w: 9, d: 8, h: 9.2, tone: 0xe2d8c8, trim: 0xf4f0e6, wins: [['f', -2.4, 7.0, 2.2, 1.7, 'bars'], ['f', 2.2, 7.0, 1.7, 1.5], ['f', -2.2, 3.4, 2.2, 1.7], ['f', 2.4, 3.2, 1.7, 1.5]], pipe: [[4.4, -4.2]], seed: 10 }), -33.4, 0, 6.8); put(home({ w: 11, d: 8, h: 6.8, tone: 0xc9b8a4, roof: 'gable', tile: 0x54647a, boards: 0.36, wins: [['f', -2.6, 4.9, 2.6, 1.7], ['f', 2.8, 4.9, 1.7, 1.5, 'bars'], ['f', 0, 1.9, 2.4, 2.0]], seed: 11 }), -46, 0, 6.8); put(home({ w: 10, d: 5, h: 6.0, tone: 0xdfe2de, roof: 'gable', tile: 0x84604e, wins: [['f', -2.4, 3.9, 2.4, 1.6], ['f', 2.4, 3.9, 1.7, 1.5]], seed: 12 }), -24, 10.6, 18.0, 0, false);
  // on the ledges and at the top: small houses and, behind them, blocks of flats that the light eats up
  put(home({ w: 9, d: 6, h: 5.8, tone: 0xdcd6ca, roof: 'gable', tile: 0x5c6c7c, wins: [['f', -2, 3.8, 2.2, 1.5, 'bars'], ['f', 2, 3.8, 1.6, 1.4]], seed: 8 }), 20.4, 5.2, 7.4, 0, false);
  put(home({ w: 8, d: 5.4, h: 5.4, tone: 0xd9e0e4, roof: 'gable', tile: 0x7a5648, boards: 0.34, wins: [['f', -1.8, 3.6, 2.0, 1.5], ['f', 1.8, 3.6, 1.5, 1.4, 'bars']], seed: 9 }), 19.2, 10.2, 15.0, 0, false); yield;
  { const B = new Kit(14), r = rng(8); for (const [x, z, w, h, d, t] of [[9.5, 52, 15, 17, 10, 0xe8e6e0], [-9, 58, 16, 22, 11, 0xdfe4ea], [24, 60, 14, 26, 11, 0xe9e2d6], [-25, 52, 13, 15, 10, 0xe6e8ea], [2, 78, 18, 30, 12, 0xe4ebf2], [-40, 62, 15, 21, 11, 0xe9e4dc], [41, 56, 15, 19, 11, 0xdde4ea], [-56, 58, 16, 25, 11, 0xe6eaee], [-72, 52, 14, 17, 11, 0xeae4da], [58, 60, 16, 24, 11, 0xe8e6e0]]) { B.add(box(w, h, d, 0.05), t, FLAT, x, h / 2, z); for (let y = 2.4; y < h - 1; y += 3.0) { B.add(box(w * 0.94, 1.0, 0.5, 0.02), 0xf6f4ee, FLAT, x, y - 0.6, z - d / 2 - 0.3); for (let q = -w / 2 + 1.5; q < w / 2 - 0.8; q += 2.5) B.add(thin(1.7, 1.5, 0.1), r() < 0.5 ? 0xb9cde0 : 0xa6bed6, FLAT, x + q, y + 0.7, z - d / 2 - 0.04); } } const o = craft(B.geo(0, 1)); o.name = 'flats'; o.castShadow = false; o.material = once('steps haze', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x9db4d2, emissiveIntensity: 0.28 })); put(o, 0, HT, 0, 0, false); }
  [[8.4, 27, 1, 2], [-12.4, 33, 3, 1], [19, 27.5, 5, 2], [-22, 29, 4, 2], [-34, 28, 0, 2], [30, 28, 2, 1]].forEach(([l, i, k, fl]) => put(makeHouse({ seed: k + 1, style: k, floors: fl }), l, HT, i, PI, false)); yield;

  // ---- small things in front: the mirror, poles with their boards and a lamp, the barrier at the top
  const t = new Kit(16);
  for (const x of [-1.5, 1.5]) t.add(tube([[x - 0.8, HT, LEN + 3], [x - 0.8, HT + 1.5, LEN + 3], [x - 0.5, HT + 1.8, LEN + 3], [x + 0.5, HT + 1.8, LEN + 3], [x + 0.8, HT + 1.5, LEN + 3], [x + 0.8, HT, LEN + 3]], 0.07, 26, 7), 0xd8d4c4, METAL);
  // the boards on the left pole: a runner on green, a row of bars on blue
  const px = HW + 1.5, pz = -1.7; t.add(box(0.95, 1.1, 0.08, 0.02), 0x2f8f6a, FLAT, px, 4.0, pz - 0.30); t.add(box(0.95, 2.2, 0.08, 0.02), 0x2f6fb4, FLAT, px, 2.3, pz - 0.30); for (const [x, y, w, h, rz] of [[0.05, 4.32, 0.16, 0.16, 0.8], [0, 4.08, 0.14, 0.36, -0.3], [-0.12, 3.82, 0.34, 0.10, 0.7], [0.16, 3.80, 0.32, 0.10, -0.8], [0.18, 4.12, 0.26, 0.08, 0.4]]) t.add(thin(w, h, 0.03), 0xf4f6f2, FLAT, px + x, y, pz - 0.36, { rz }); for (let i = 0; i < 4; i++) t.add(thin(0.46, 0.09, 0.03), 0xf4f6f2, FLAT, px, 3.0 - i * 0.44, pz - 0.36), t.add(thin(0.09, 0.30, 0.03), 0xf4f6f2, FLAT, px + (i % 2 ? 0.1 : -0.1), 3.0 - i * 0.44, pz - 0.36);
  t.add(tube([[px, 6.6, pz], [px - 0.8, 6.9, pz - 0.1], [px - 1.5, 6.9, pz - 0.1]], 0.05, 12, 6), IRON, METAL); t.add(box(1.7, 0.2, 0.34, 0.05), 0xdfe3e2, METAL, px - 2.0, 6.86, pz - 0.1); t.add(box(1.5, 0.06, 0.2, 0.02), 0xffffff, FLAT, px - 2.0, 6.74, pz - 0.1);
  const small = craft(t.geo(0, 1)); small.name = 'stairs things'; put(small, 0, 0, 0); put(makeCornerMirror({}), -HW - 4.9, 0, -4.6, PI); yield;
  const P = [[px, 0, pz], [HW + 1.5, on(BOLD) + 0.3, BOLD - 0.9], [-HW - 4.0, 0, -2.0], [HW + 2.6, HT + 1, 23], [-HW - 2.8, HT, 25.6], [-HW - 13, 0, -4.4]]; for (const [l, y, i] of P) put(makeUtilityPole({ seed: 1 }), l, y, i);
  { const w = (a, b, da = 0, db = da) => { const p = at(P[a][0], P[a][2]), q = at(P[b][0], P[b][2]); return [[p.x, P[a][1] + 8.0 - da, p.z], [q.x, P[b][1] + 8.0 - db, q.z]]; }, far = (a, l, i, y) => { const p = at(P[a][0], P[a][2]), q = at(l, i); return [[p.x, P[a][1] + 8.0, p.z], [q.x, y, q.z]]; }; const o = wires([w(0, 2), w(0, 2, 0.7), w(0, 2, 1.3), w(0, 1), w(0, 1, 0.7), w(1, 2, 0.3, 0.2), w(1, 3), w(1, 3, 0.7), w(3, 4), w(3, 4, 0.7), w(2, 4), w(2, 5), w(2, 5, 0.7), far(0, 34, -2, 8.4), far(5, -40, -2, 8.6), far(1, -HW - 1.2, 8, 10.2), far(0, 8.6, -1.9, 7.4), far(3, 40, 24, HT + 8), far(4, -44, 24, HT + 8)], { sag: 0.8, w: 0.034 }); W.add(o); seen.push(o); } yield;

  // ---- what grows: bushes at the foot on both sides, green on every ledge, trees over the blocks on the right, two that hold the picture
  const r = rng(23), B = [], bush = [shrub(2), shrub(5)], half = (L, q) => L.filter((_, i) => i % 2 === q);
  const near = [[HW + 1.5, 0, -0.7, 0.4, 1.35], [HW + 2.9, 0, -1.2, 2, 1.6], [-HW - 4.1, 0, -4.4, 1, 1.2], [-HW - 6.9, 0, -4.2, 3, 1.9], [-HW - 8.8, 0, -4.4, 5, 2.2], [-HW - 10.8, 0, -4.0, 0, 1.9], [HW + 1.75, 2.2, 3.4, 1, 0.85], [HW + 1.8, 3.9, 6.0, 2, 0.8], [18.4, 0, -1.2, 0, 1.5]]; for (const q of [0, 1]) many(bush[q], half(near, q));
  for (let i = 0; i < 6; i++) { const z = PARA + 1.2 + i * 1.8, y = on(z) + 2.6; many(bush[i % 2], [[-HW - 1.35 - r() * 0.4, y, z, r() * TAU, 0.75 + r() * 0.5]], false); }
  for (let i = 0; i < (W.low ? 8 : 12); i++) { const e = r(), left = i % 3 !== 0, [z, y] = left ? (e < 0.42 ? [3.2 + r() * 1.2, 5.2] : e < 0.8 ? [11.3 + r() * 1.4, 10.2] : [19.8 + r() * 2, HT]) : (e < 0.6 ? [15.6 + r() * 1.6, 10.6] : [21.8 + r() * 1.6, HT]), l = 15.4 + Math.pow(r(), 1.4) * 18, p = at(left ? l : -l, z); B.push([p.x, y, p.z, r() * TAU, 1.2 + r()]); }
  for (const q of [0, 1]) W.many(bush[q], half(B, q)); yield;      // (these do not show in the wet street: too high up)
  // (on the right close by only at the very top: lower down they would throw their shade over the lit half of the steps. The one before the plastered house draws its leaves on the wall)
  many(lane(4), [[-15.2, 0, -5.6, 2, 1.42]]); many(lane(4), [[HW + 4.6, HT + 1, 21.5, 3, 0.9], [-HW - 3.6, HT + 2.6, 22.4, 4, 0.95]], false);
  many(lane(7, true), [[9.6, on(12) + 4.4, 13.4, 5, 0.7], [27, 5.2, 5, 0.6, 1.0], [-14.6, 10.6, 17.4, 1.7, 0.9], [-9.8, HT + 2.2, 20.6, 0.5, 0.95], [-27.5, 0, 1.4, 1.2, 1.1], [-39.6, 0, 3, 3, 1.1], [6.6, HT, 38, 3, 1.1], [-7.6, HT, 44, 0, 1.2], [-19, HT, 24, 1, 1.0], [-28, HT, 24, 4, 1.1], [23, HT, 24, 1, 1.1], [-34, 10.6, 17.6, 2, 1.0], [-44, HT, 25, 0, 1.2]], false);
  // boughs over the plastered house's front that no picture shows: what is seen of them is their shade on the wall
  { const r = rng(83), L = []; for (let i = 0; i < 15; i++) { const f = i / 14; L.push([(f - 0.5) * 6.4 + (r() - 0.5), Math.sin(f * 5.2) * 0.9 + (r() - 0.5) * 1.3, (r() - 0.5) * 0.9, 0.36 + 0.34 * r()]); } const o = mesh(once('steps shade boughs', () => crown(L, { seed: 9, leaf: 0.5, light: W.low }).geo), once('steps unseen', () => { const m = leaves(0.05).clone(); m.colorWrite = m.depthWrite = false; return m; })); o.name = 'leaf shade'; o.receiveShadow = false; put(o, -15.6, 15.0, -6, 0, false); }
  // the light up there, into which the last steps go: behind them, and a breath of it before them
  for (const [z, y, w, h, a] of [[LEN + 9, HT + 3.5, 46, 20, 0.62], [LEN + 1.5, HT + 1.6, 26, 9, 0.24]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(PI), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffeedd, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.name = 'light up there'; o.renderOrder = 4; put(o, 0, y, z, 0, false); } yield;
  // and far up, late in the spring, the last two cherry trees in flower
  many(M.makeCherry({ seed: 1, far: true }), [[15.5, HT, 23.5, 0, 1.15], [-23.6, HT, 23.4, 2, 1.2]], false); yield;

  // ---- behind whoever stands here: the low houses along the way that leads to the foot
  if (back + backR) { const q = rng(61), T = []; let i = 0; for (let z = -11.5; z > -Math.max(back, backR) - 6; z -= 9.4) for (const e of [1, -1]) if (-z < (e > 0 ? back : backR) + 6) for (let n = 0; n < 4; n++) { const w = 6.6 + q() * 2.6, d = 6 + q() * 1.6, h = 4.6 + (q() < 0.5 ? 0 : 2.2) + q() * 0.8, x = e * (14.4 + n * 10.2 + q() * 1.6), v = z + (q() - 0.5) * 2, p = at(x, v), free = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => { const t = at(x + a * w / 2, v + b * d / 2); return W.gap(t.x, t.z) > 1.9; }); i++;
      if (!free || !W.clear(p.x, p.z, { hw: w / 2 + 0.5, hd: d / 2 + 0.7, H: h + 1.2, ry })) { if (q() < 0.5 && W.gap(p.x, p.z) > 3) T.push([x, 0, v, q() * TAU, 1]); continue; } put(lowHouse(i, w, d, h), x, 0, v, e > 0 ? (i % 3 ? 0 : PI / 2) : (i % 3 ? PI : -PI / 2), !n); if (n % 2) yield; }
    many(bush[0], T, false); }
  return { at, HT, LEN };
}
