// The long stairs of the last scene: narrow and steep, thirty-six steps between old walls, three red rails, a warm band of sun
// that crosses them slantwise because of the house on the right. Left of them, from the foot up: a white boarded house whose wall
// is cut off aslant along a pipe, a curtain of green, a wall of rough boulders on a skirting of old concrete. Right of them a dark
// parapet, a plastered house with its garden gate, higher up mossy blocks under trees. Above pale houses in the light; and whoever
// looks back from up there sees roofs, blue sheet iron and brown tiles, and the lane between them.
//
//   const hill = yield* steps(W, { x, z, ry, roofs: 18 }, seen);     x, z: the middle of the lowest step; ry: which way they climb (PI / 4: up the picture)
//       roofs: how many metres of low houses stand along the way before the foot, or [left, right] (0 none); they keep off the way and out of its pictures
//       lots: more of them, each where you say: [[left, into, quarter turns (0: its door looks at us, 1: to the right), height of the ground], ...]
//       flats: false: no blocks of flats on the hilltop (whoever calls puts the city there)
//   hill = { at(left, into) -> { x, z }, HT, LEN }        metres to the left of the middle and into the picture; how high they end, how long they are
// In here everything stands in the stairs' own measure: x to the left as one looks up, y up, z into the hill.
import * as THREE from 'three';
import { mesh, Kit, craft, box, once, METAL, PAINT as FLAT, tube, ball, glowTex, canvasTex, stuckOn } from 'models/core.js';
import * as M from 'models/plants.js';
import { broad, farBroad, heap, potted } from 'models/broad.js';
import { cherry } from 'models/cherry.js';
import { climber } from './hedge.js';
import { fern } from 'models/undergrowth.js';
import { plantOut } from 'models/leaves.js';
import { crown } from 'models/crown.js';
import { rockFinish } from 'models/rocks.js';
import { carve, plane, facets } from 'models/carve.js';
import { makeUtilityPole, makeCornerMirror, makeHouse } from 'models/street.js';
import { aged, thin, laneHouse, entrance, plate, cooler, pots } from 'models/lanehouse.js';
import { rng, PI, TAU } from './land.js';
import { wires } from './city.js';
import { Blocks, FLATS, PUNCH, RIBBON } from './skyline.js';
import { front, throws } from './lightshade.js';
import { groundMat, PAINT } from '../engine/ground.js';

const N = 36, RISE = 0.40, TREAD = 0.62, HW = 4.2, HT = N * RISE, LEN = N * TREAD, on = (z) => Math.max(0, Math.min(HT, z / TREAD * RISE));
const G = 84, RED = 0xb4605e, IRON = 0x8a9096, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// a flat shape in (z, y) drawn out along x from x0 to x1
const slab = (pts, x0, x1) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(PI / 2).translate(x0, 0, 0); g.deleteAttribute('uv'); return g; };
const old = (k, amount = 1) => { const o = new THREE.Mesh(k, aged(amount)); o.castShadow = o.receiveShadow = true; return o; };

// the stairs as fifty years have left them: the middle of every step trodden pale, dirt and moss in the corner under the next one and toward the walls,
// stains run down the fronts, and in April the fallen petals, swept by the wind into just those corners
const trodden = () => once('steps trodden', () => { const m = aged(0.9), was = m.onBeforeCompile, c = m.clone(); c.customProgramCacheKey = () => 'craft trodden'; c.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('void main() {', `
  vec4 petal(vec2 p, float many) { vec2 g = p / 0.105, i = floor(g), f = fract(g) - 0.5; float a = cN(i * 7.31 + 3.0), b = cN(i.yx * 5.17 + 11.0), t = a * 19.0; f -= 0.5 * (vec2(b, cN(i * 3.7 + 29.0)) - 0.5); f = mat2(cos(t), -sin(t), sin(t), cos(t)) * f; float d = length(f * vec2(1.0, 1.55)) + 0.05 * f.x, w = fwidth(g.x) + fwidth(g.y); return vec4(mix(vec3(0.95, 0.72, 0.78), vec3(1.0, 0.90, 0.92), b), step(1.0 - many, cN(i * 11.7 + 0.5)) * smoothstep(0.34 + 0.25 * w, 0.27 - 0.25 * w, d) * smoothstep(1.6, 0.5, w)); }
  void main() {`)
  .replace('#include <roughnessmap_fragment>', `if (cK < 0.5 && abs(vOld.x) < ${(HW + 0.008).toFixed(3)} && vOld.z > -0.3 && vOld.z < ${(LEN + 0.6).toFixed(2)}) { float up = normalize(vOldN).y, t = fract(vOld.z / ${TREAD.toFixed(2)}), hi = fract(vOld.y / ${RISE.toFixed(2)} + 0.001), wall = smoothstep(${(HW - 1.5).toFixed(2)}, ${HW.toFixed(2)}, abs(vOld.x) + 0.9 * (cN(vOld.xz * 1.7) - 0.5)), n1 = cN(vOld.xz * 2.3), n2 = cN(vOld.xz * vec2(9.0, 11.0)), close = 1.0 - smoothstep(0.02, 0.09, fwidth(vOld.x));
      if (up > 0.5) { float way = exp(-pow((abs(vOld.x) - 2.0) / 1.25, 2.0)), dirt = smoothstep(0.62, 1.0, t + 0.22 * (n1 - 0.5)) * (0.55 + 0.6 * n2) + 0.6 * wall * n1; diffuseColor.rgb *= 1.0 + 0.12 * way * (1.0 - t); diffuseColor.rgb *= 0.90 + 0.20 * cN(vOld.xz * vec2(1.3, 6.0)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.50, 0.49, 0.44), clamp(dirt, 0.0, 1.0) * 0.75);
        float moss = smoothstep(0.55, 0.85, wall * 0.7 + 0.45 * smoothstep(0.7, 1.0, t) + 0.5 * (n1 - 0.5) + 0.25 * (n2 - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.27, 0.09) * (0.7 + 0.7 * n2), moss * 0.8); diffuseColor.rgb *= 1.0 + 0.16 * close * (cN(vOld.xz * 46.0) - 0.5);
        vec4 pe = petal(vOld.xz, 0.10 + 0.34 * smoothstep(0.35, 0.95, t) * smoothstep(0.35, 0.7, n1) + 0.34 * wall * smoothstep(0.4, 0.8, n1)); diffuseColor.rgb = mix(diffuseColor.rgb, pe.rgb, pe.a * 0.95); }
      else if (up > -0.5) { float run = cN(vec2(vOld.x * 5.0, vOld.y * 0.6)), low = smoothstep(0.45, 0.0, hi + 0.35 * (cN(vec2(vOld.x * 2.2, floor(vOld.z / ${TREAD.toFixed(2)}) * 3.1)) - 0.5)); diffuseColor.rgb *= 1.0 - 0.34 * smoothstep(0.42, 0.85, run) - 0.22 * low; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.27, 0.12), 0.65 * smoothstep(0.62, 0.95, low * 0.8 + wall * 0.6 + 0.3 * (run - 0.5))); diffuseColor.rgb *= 1.0 + 0.12 * close * (cN(vOld.xy * vec2(34.0, 40.0)) - 0.5); } }
      #include <roughnessmap_fragment>`); }; return c; });

// ---------------------------------------------------------------- the stairs themselves
const PARA = 13.4;      // (how far into the hill the parapet runs; from there on a wall of blocks)
function flight() {
  const k = new Kit(9), r = rng(5), T = new THREE.Color(0xdcd4c4), C = new THREE.Color();
  for (let i = 0; i < N; i++) { const y = (i + 1) * RISE, z = i * TREAD, w = 0.92 + 0.12 * r(); k.add(thin(HW * 2, RISE + 0.1, 0.3), C.set(0xa89e8e).multiplyScalar(0.94 + 0.1 * r()).getHex(), FLAT, 0, y - RISE / 2 - 0.05, z + 0.17); k.add(box(HW * 2, 0.09, TREAD + 0.12, 0.02), C.copy(T).multiplyScalar(w).getHex(), FLAT, 0, y - 0.045, z + TREAD / 2 - 0.02, { v: 0.05 }); k.add(thin(HW * 2, 0.05, 0.09), 0xf8e8cc, FLAT, 0, y - 0.012, z + 0.02);
    for (let x = -HW + 0.5 + r() * 1.2; x < HW - 0.3; x += 1.25 + r() * 0.35) k.add(thin(0.035, RISE - 0.09, 0.03), 0x8c7c6c, FLAT, x, y - RISE / 2 - 0.06, z + 0.01); }      // (the joints between the blocks they are laid of)
  // what is under them
  k.add(slab([[0.3, -0.4], [LEN, HT - 0.5], [LEN + 14, HT - 0.5], [LEN + 14, -0.4]], -HW, HW), 0x8d8078, FLAT); k.add(box(HW * 2 + 1.2, 0.3, 15, 0.03), 0xd2c4a6, FLAT, 0, HT - 0.15, LEN + 7.5);
  // the kerb on the left; where the boulders begin it becomes a skirting as high as a man, stained, in pieces that step up
  for (let i = 0; i < 3; i++) { const a = i * BOLD / 3, b = (i + 1) * BOLD / 3 - 0.05; k.add(slab([[a, on(a) - 0.6], [a, on(a) + 0.62], [b, on(b) + 0.62], [b, on(b) - 0.6]], HW, HW + 0.55), 0xb5a78e, FLAT, 0, 0, 0, { v: 0.12 }); }
  for (let i = 0, n = 5; i < n; i++) { const L = LEN + 2.5 - BOLD, a = BOLD + i * L / n, b = BOLD + (i + 1) * L / n - 0.05, up = 1.75 + (i ? 0.25 * (i % 2) : -0.35); k.add(slab([[a, on(a) - 0.8], [a, on(a) + up], [b, on(b) + up], [b, on(b) - 0.8]], HW, HW + 0.9), 0x8b7c68, FLAT, 0, 0, 0, { v: 0.12 }); }
  // the parapet on the right: high, dark with age, in pieces that step up, a coping on each
  for (let i = 0; i < 3; i++) { const a = i * PARA / 3 - (i ? 0 : 0.7), b = (i + 1) * PARA / 3 - 0.04, up = 2.2 + 0.3 * (i % 2), y0 = on(a) + up, y1 = on(b) + up; k.add(slab([[a, -0.2], [a, y0], [b, y1], [b, -0.2]], -HW - 0.75, -HW - 0.02), 0x81766a, FLAT, 0, 0, 0, { v: 0.12 }); k.add(slab([[a - 0.06, y0], [a - 0.06, y0 + 0.16], [b, y1 + 0.16], [b, y1]], -HW - 0.85, -HW + 0.06), 0xaea08c, FLAT); k.add(slab([[a + 0.02, -0.2], [a + 0.02, y0 - 0.12], [b + 0.04, y1 - 0.12], [b + 0.04, -0.2]], -HW - 1.35, -HW - 0.70), 0x857a6c, FLAT, 0, 0, 0, { v: 0.10 }); }      // (and what lies between it and the plastered house: filled in, a hand below the coping)
  const o = old(k.geo(0, 1), 0.9); o.material = trodden(); o.name = 'stairs'; o.userData.joins = true; return o;
}
// three rails: posts, a hand rail that turns down at both ends, two thinner bars below it; broken once, as they are
function rails(plain = false) {      // (plain: as the wet street shows them)
  const k = new Kit(10), top = 1.80, bars = [[top, 0.045], [1.16, 0.028], [0.54, 0.028]], parts = [[0.1, 7.6], [8.1, 15.2], [15.7, LEN + 1.6]], y = (z) => z < 0 ? 0 : on(z) + RISE * 0.5, post = once('steps post', () => { const g = new THREE.CylinderGeometry(0.034, 0.034, 1, 8); g.deleteAttribute('uv'); return g; });
  for (const x of [-HW + 0.30, 0, HW - 0.30]) for (const [a, b] of parts) {
    for (const [h, q] of bars) { const P = [[x, y(a) + (h === top ? 0.02 : h), a - (h === top ? 0.02 : 0)]]; if (h === top) P.push([x, y(a) + h * 0.86, a - 0.03], [x, y(a) + h + 0.02, a + 0.16]); const n = 4; for (let i = 1; i < n; i++) { const z = a + (b - a) * i / n; P.push([x, y(z) + h, z]); } if (h === top) P.push([x, y(b) + h, b - 0.16], [x, y(b) + h * 0.86, b + 0.03], [x, y(b), b + 0.02]); else P.push([x, y(b) + h, b]); k.add(tube(P, q, plain ? 10 : 34, plain ? 4 : 8), RED, FLAT, 0, 0, 0, { v: 0 }); }
    const n = Math.round((b - a) / 1.9); for (let i = 1; i < n; i++) { const z = a + (b - a) * i / n; k.add(post, 0xa85a58, FLAT, x, y(z) + top / 2, z, { sy: top, g: 1 }); k.add(thin(0.2, 0.05, 0.2), 0x8a8478, METAL, x, on(z) + RISE * 0.55, z); } }
  const o = craft(k.geo(0, 1)); o.name = 'stair rails' + (plain ? ' in the wet' : ''); o.userData.joins = true; o.castShadow = false; return o;
}

// ---------------------------------------------------------------- the left side, close by the steps
const BOLD = 8.9, ridge = (z) => Math.min(on(z) + 4.7, HT + 1.5);      // (where the boulders begin; how high they stand)
// one of them: split on every side and never worn round, about 2 across; one skin, light on the face it shows (-x or -z), moss and dark where it goes in between the others
const chunk = (n, low) => once('steps chunk' + n + (low === 2 ? 'far' : !!low), () => { const r = rng(n * 53 + 7), pl = []; for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + 0.5) / 11, a = i * 2.39996 + r() * 1.3, q = Math.sqrt(1 - y * y), v = [Math.cos(a) * q, y + (r() - 0.5) * 0.5, Math.sin(a) * q], l = Math.hypot(...v), d = 0.70 + r() * 0.26; pl.push(plane(v, v.map(e => e / l * d))); }
  const g = carve((x, y, z) => { let d = -9; for (const q of pl) d = Math.max(d, q[0] * x + q[1] * y + q[2] * z - q[3]); return d + 0.07 * facets(x + n * 7, y, z, 0.8); }, [-1.25, -1.25, -1.25], [1.25, 1.25, 1.25], low === 2 ? 0.7 : low ? 0.42 : 0.27, (p, m, wear) => { const f = Math.max(-m[0], -m[2], m[1] * 0.8), e = Math.max(0, Math.min(1, (f - 0.25) / 0.45)), b = Math.max(0, Math.min(1, (Math.max(-p[0], -p[2]) + 0.25) / 0.6)), k = (0.52 + 0.42 * e * (0.4 + 0.6 * b) + 0.06 * wear) * (0.95 + 0.08 * p[1]); return [k * (0.90 + 0.10 * e), k, k * (0.72 + 0.22 * e)]; }); g.deleteAttribute('uv'); return g; });
// the boulders: laid dry, fitted, no two alike, warm where the sun is on them; earth behind them
function boulders(low, far = false) {
  const k = new Kit(21), r = rng(77), TON = [0xb4aa8c, 0x9a9078, 0xc6bc9c, 0x8a8068, 0xa9a082, 0x928c74], dark = (x, y) => 0.80 + 0.26 * y;
  k.add(slab([[BOLD + 0.5, 0], [BOLD + 0.5, ridge(BOLD) - 0.4], [16.6, HT + 1.0], [LEN + 3, HT + 1.0], [LEN + 3, 0]], HW + 1.5, 14.6), 0x4c4a30, FLAT);
  // thrown in, the big ones first, small ones where the big ones leave room; u along the wall, y up
  const lay = (at, w, y0, y1, turn) => { const L = [], cell = new Map(), key = (u, y) => Math.floor(u / 1.5) + ',' + Math.floor(y / 1.5); for (let i = 0, n = Math.round(w * (low ? 90 : 170)); i < n; i++) { const R = 0.46 - 0.30 * Math.pow(i / n, 0.40) + 0.08 * r(), u = r() * w, lo = y0(u), hi = y1(u), y = lo + r() * (hi - lo); let ok = true; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (const [u1, y1, R1] of cell.get(key(u + a * 1.5, y + b * 1.5)) || []) if (Math.hypot(u - u1, (y - y1) * 1.22) < (R + R1) * 0.80) { ok = false; break; } if (!ok) continue; const c = key(u, y); if (!cell.has(c)) cell.set(c, []); cell.get(c).push([u, y, R]); L.push([u, y, R]); }
    for (const [u, y, R] of L) { const [x, z] = at(u), lean = (y - y0(u)) * 0.16 + r() * 0.05, q = 1.24 * R, d = 0.30 + R * 0.30, seg = low ? 9 : R > 0.42 ? 15 : 10; k.add(chunk(Math.floor(r() * 9), far ? 2 : low || seg < 11), TON[Math.floor(r() * 6)], FLAT, x + (turn ? 0 : lean), y, z + (turn ? lean : 0), { sx: turn ? q : d, sy: q * 0.98, sz: turn ? d : q, [turn ? 'rz' : 'rx']: (r() - 0.5) * 0.8, tint: dark, v: 0.26 }); } };
  lay((u) => [HW + 1.16, BOLD + 0.2 + u], LEN + 2.6 - BOLD, (u) => on(BOLD + u) + 1.6, (u) => ridge(BOLD + u) - 0.1, false); lay((u) => [HW + 1.2 + u, BOLD + 0.3], 8.8, () => 4.6, () => ridge(BOLD) - 0.1, true);
  const o = new THREE.Mesh(k.geo(0, 1), once('steps boulders', () => rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { dust: 0x7f8850, dustK: 0.42, crack: 0x4a4238, bump: 0.7, size: 2.6, gain: 1.12, low: 1.2, joints: 0 }))); o.castShadow = !far; o.receiveShadow = true; o.name = 'boulders'; o.userData.joins = true; return o;
}
// the green that hangs over them: masses of leaves along the ridge, trailing down here and there, and a whole curtain at the lower end. In three pieces, so that only the nearest is drawn leaf by leaf
function hanging() {
  const L = [], r = rng(52), S = (x, y, z, R) => { L.push([x, y, z, R]); };
  for (let z = BOLD + 0.6; z < LEN + 2; z += 0.95 + r() * 0.5) { const R = 0.62 + r() * 0.40; S(HW + 1.5 + r() * 0.5, ridge(z) + 0.05, z, R); if (r() < 0.45) { let y = ridge(z) - 0.7, q = R * 0.72; for (let n = 1 + Math.floor(r() * 3); n > 0; n--) { S(HW + 1.12 + r() * 0.15, y, z + (r() - 0.5) * 0.5, q); y -= q * 0.95; q *= 0.84; } } }
  for (let i = 0; i < 12; i++) { const f = i / 11, y = ridge(BOLD) + 0.5 - f * 5.0; S(HW + 2.05 + 0.30 * Math.sin(i * 2.1) - f * 0.5, y, BOLD - 0.1 + 0.30 * Math.cos(i * 1.7), 0.74 - 0.22 * Math.abs(f - 0.3) + r() * 0.15); }      // the curtain: it leaves the first stones by the steps bare
  for (let x = HW + 3.2; x < 14; x += 1.25) S(x, ridge(BOLD) + 0.25 - r() * 0.9, BOLD + 0.1, 0.75 + r() * 0.4);
  for (let z = BOLD + 1.4; z < LEN + 1; z += 0.8 + r() * 1.3) S(HW + 0.98 + r() * 0.1, on(z) + 1.7 + r() * (ridge(z) - on(z) - 2.4), z, 0.15 + 0.13 * r());      // (and what has seeded itself in the cracks)
  return [[-9, 11.5], [11.5, 17], [17, 99]].map(([a, b], i) => heap(L.filter((q) => q[2] >= a && q[2] < b), { seed: 5 + i, hue: 0.17, all: true, near: 12 }));
}
// the green of an old lane: olive where the sun is on it, blue in its shade, never fresh paint. (GREEN: for what only throws a shade)
const GREEN = [0x55703a, 0x456035, 0x688444, 0x82964c], leaves = (sway) => M.leafMat(GREEN, 'fine', { seed: 5, wind: [sway, 1.6], near: true });
// bushes: three shapes, evergreen and dark, one of them fresher
const shrubs = () => [broad({ kind: 'bush', seed: 1, hue: 0.17 }), broad({ kind: 'bush', seed: 4, hue: 0.13 }), broad({ kind: 'bush', seed: 3, hue: 0.26 })];
// the strip between the kerb and the white house: earth, and what grows on it (below, FOOT); on the house's wall the slanting edge with the pipe along it
function gap() {
  const k = new Kit(22), X = WHITE[0] - WHITE[2] / 2, z1 = WHITE[1] + WHITE[3] / 2; k.add(slab([[-0.1, 0], [-0.1, 0.35], [BOLD + 0.4, on(BOLD) + 0.5], [BOLD + 0.4, 0]], HW + 0.5, X + 0.1), 0x6f6248, FLAT);
  k.add(slab([[-0.1, 0], [2.3, 1.9], [z1 + 0.02, 8.1], [z1 + 0.02, 0]], X - 0.09, X + 0.02), 0x59606c, FLAT); for (let z = 2.6; z < z1; z += 1.35) k.add(thin(0.05, 7, 0.06), 0x474e5a, FLAT, X - 0.1, Math.min(1.9 + (z - 2.3) * 1.08, 8.0) - 3.52, z);
  k.add(tube([[X - 0.16, 9.5, z1 - 0.12], [X - 0.16, 8.5, z1 - 0.12], [X - 0.16, 8.12, z1 - 0.24], [X - 0.16, 7.7, z1 - 0.62], [X - 0.16, 5.05, 5.2], [X - 0.16, 2.05, 2.42], [X - 0.16, 1.7, 2.22], [X - 0.16, 0.2, 2.2]], 0.085, 48, 8), 0xc9ccca, METAL); for (const z of [3.2, 5.2, 7.2]) k.add(box(0.2, 0.16, 0.12, 0.02), 0x9aa0a4, METAL, X - 0.13, 2.05 + (z - 2.42) * 1.08, z);
  k.add(box(X - HW - 0.55, 0.62, 0.30, 0.05), 0x9b9284, FLAT, (X + HW + 0.45) / 2, 0.31, -0.22);
  const o = old(k.geo(0, 1), 0.8); o.name = 'by the white house'; o.userData.joins = true; return o;
}

// ---------------------------------------------------------------- the slope further out, in steps of its own; and the wall of blocks on the right, higher up
const WHITE = [10.5, 3.9, 7.2, 8.2], OUT = 14.6, TERRACE = { left: [[2.4, 0, 5.2], [10.4, 5.2, 10.2], [18.6, 10.2, HT]], right: [[14.8, 0, 10.6], [20.6, 10.6, HT]] };      // (WHITE: the boarded house: its middle, x and z, how wide, how deep)
function walls() {
  const k = new Kit(12), r = rng(31), TON = [0xb09a86, 0x9d8875, 0xc2ad98, 0x8d7c6d, 0xa79c8a], MOSS = [0x7f8272, 0x6d7266, 0x8d8c7a, 0x747a5e, 0x93907f];
  const blocks = (x0, x1, z, y0, y1) => { front(k, () => k.add(box(x1 - x0, y1 - y0, 0.5, 0.02), 0x5f554d, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.42)); const h = 0.86; for (let y = y0, j = 0; y < y1 - 0.2; y += h, j++) for (let x = x0 + (j % 2 ? -0.5 : 0); x < x1; x += 1.28) { const a = Math.max(x0, x), b = Math.min(x1, x + 1.22); if (b - a < 0.2) continue; k.add(box(b - a, Math.min(h, y1 - y) - 0.06, 0.5, 0.06), TON[Math.floor(r() * 5)], FLAT, (a + b) / 2, y + Math.min(h, y1 - y) / 2, z + r() * 0.05 + (y - y0) * 0.05, { v: 0.16 }); } };
  const plain = (x0, x1, z, y0, y1, c) => { front(k, () => k.add(box(x1 - x0, y1 - y0, 0.6, 0.02), c, FLAT, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.3, { v: 0.08 })); for (let x = x0 + 3; x < x1; x += 3) k.add(thin(0.05, y1 - y0, 0.05), 0x8f857c, FLAT, x, (y0 + y1) / 2, z); k.add(box(x1 - x0 + 0.1, 0.22, 0.8, 0.03), 0xd6cabb, FLAT, (x0 + x1) / 2, y1 + 0.05, z + 0.3); };
  const F = 30; { const [a, b, c] = TERRACE.left; blocks(OUT, F, a[0], a[1], a[2]); plain(OUT, G, b[0], b[1], b[2], 0xb3a698); plain(OUT, G, c[0], c[1], c[2], 0xbfb2a4); } { const [a, b] = TERRACE.right; blocks(-F, -14, a[0], a[1], a[2]); plain(-G, -F, a[0], a[1], a[2], 0xa99c8e); plain(F, G, TERRACE.left[0][0], 0, 5.2, 0xa99c8e); plain(-G, -14, b[0], b[1], b[2], 0xb9ad9f); }
  // the blocks along the steps, as high as two men, dark in their own shade; earth behind them
  const up = (z) => on(z) + 2.75, X = -HW - 0.36, h = 0.50; front(k, () => k.add(slab([[PARA + 0.1, 0], [PARA + 0.1, up(PARA) - 0.1], [LEN, up(LEN) - 0.1], [LEN + 2.6, up(LEN) - 0.1], [LEN + 2.6, 0]], -13.9, X - 0.2), 0x474a3e, FLAT));
  for (let y = 7.5, j = 0; y < HT + 2.7; y += h, j++) for (let z = PARA + (j % 2 ? -0.55 : 0); z < LEN + 2.5; z += 1.12) { const a = Math.max(PARA, z), b = Math.min(LEN + 2.6, z + 1.08), m = (a + b) / 2; if (b - a < 0.2 || y + h < on(m) - 0.2 || y > up(m) - 0.12) continue; k.add(box(0.42, h - 0.05, b - a, 0.05), MOSS[Math.floor(r() * 5)], FLAT, X - 0.06 - r() * 0.05 - (y - on(m)) * 0.03, y + h / 2, m, { v: 0.22 }); }
  front(k, () => { k.add(slab([[PARA - 0.05, up(PARA) - 0.05], [PARA - 0.05, up(PARA) + 0.17], [LEN, up(LEN) + 0.17], [LEN + 2.7, up(LEN) + 0.17], [LEN + 2.7, up(LEN) - 0.05], [LEN, up(LEN) - 0.05]], X - 0.75, X + 0.22), 0x9a9684, FLAT); k.add(box(1.0, up(PARA) + 0.9, 0.9, 0.05), 0xb2a994, FLAT, X - 0.18, (up(PARA) + 0.9) / 2, PARA - 0.2); }); k.add(box(1.25, 0.16, 1.15, 0.03), 0xc6bda6, FLAT, X - 0.18, up(PARA) + 0.95, PARA - 0.2);
  // a net fence along the upper edges
  for (const [x0, x1, z, y] of [[OUT, 40, 18.9, HT], [-40, -14, 20.9, HT], [OUT, 30, 10.8, 10.2]]) { for (const h of [0.5, 1.0, 1.7]) k.add(thin(x1 - x0, 0.06, 0.06), IRON, METAL, (x0 + x1) / 2, y + h, z); for (let x = x0; x < x1; x += 2.2) k.add(thin(0.08, 1.8, 0.08), IRON, METAL, x, y + 0.9, z); }
  const o = throws(old(k.geo(0, 1), 0.9), k.shade); o.name = 'stair walls'; o.userData.joins = true; return o;
}
// the garden gate of the plastered house: a post of crumbling plaster, a wall with a cap of tiles, a small roof over the door; a round lamp
function gate() {
  const k = new Kit(24), x = -HW - 2.0, z = -2.9, CAP = 0x75808a; k.add(box(1.25, 4.0, 1.1, 0.06), 0xdccfb0, FLAT, x, 2.0, z); k.add(box(1.5, 0.22, 1.35, 0.04), 0xcfc3a4, FLAT, x, 4.05, z); k.add(box(1.4, 0.5, 1.25, 0.05), 0x9a8f7c, FLAT, x, 0.25, z);
  // where the plaster has come off, in flakes with torn edges, the wall under it shows
  const flake = (n, w, h) => once(`steps flake${n}`, () => { const r = rng(n * 13 + 1), P = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, q = 0.62 + 0.38 * r(); return new THREE.Vector2(Math.cos(a) * w * q, Math.sin(a) * h * q); }), g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 0.02, bevelEnabled: false }); g.deleteAttribute('uv'); return g; });
  [[-0.34, 0.95, 0.24, 0.46], [0.36, 2.75, 0.20, 0.52], [0.10, 0.62, 0.34, 0.20]].forEach(([a, b, w, h], i) => { for (const e of [0, 1]) k.add(flake(i, w * (e ? 0.84 : 1), h * (e ? 0.84 : 1)), e ? 0xc4b28a : 0xdac999, FLAT, x + a, b, z - 0.565 - e * 0.012); k.add(flake(i + 4, w, h), 0xcbb98f, FLAT, x - 0.64, b + 0.4, z + a * 0.8, { ry: PI / 2 }); });
  const roof = (x0, x1, y, w, th) => { const L = x1 - x0, m = (x0 + x1) / 2; for (const s of [-1, 1]) { k.add(box(L, th, w, 0.02), CAP, FLAT, m, y - w * 0.18, z + s * w * 0.42, { rx: s * 0.46 }); for (let i = 0; i * 0.42 < L; i++) k.add(thin(0.13, 0.07, w), 0x8a959e, FLAT, x0 + 0.1 + i * 0.42, y - w * 0.18 + th * 0.7, z + s * w * 0.42, { rx: s * 0.46 }); } k.add(box(L + 0.12, 0.2, 0.26, 0.05), 0x5f6a74, FLAT, m, y + 0.08, z); };
  k.add(box(4.2, 2.1, 0.4, 0.02), 0xe4dcc8, FLAT, x - 6.9, 1.05, z); roof(x - 9.1, x - 4.75, 2.42, 0.5, 0.08); for (const q of [-4.5, -1.5]) k.add(box(0.26, 3.1, 0.26, 0.03), 0x7a5a42, FLAT, x + q, 1.55, z); k.add(box(3.6, 0.24, 0.3, 0.03), 0x7a5a42, FLAT, x - 3.0, 2.95, z); roof(x - 5.1, x - 0.85, 3.72, 1.15, 0.12); k.add(box(2.7, 2.8, 0.1, 0.02), 0x8d6d50, FLAT, x - 3.0, 1.4, z + 0.05); for (let i = 0; i < 8; i++) k.add(thin(0.04, 2.8, 0.05), 0x5f4634, FLAT, x - 4.2 + i * 0.345, 1.4, z - 0.02);
  k.add(tube([[x - 0.95, 0, z - 0.8], [x - 0.95, 1.7, z - 0.8]], 0.05, 4, 6), 0x6a6f72, METAL); k.add(ball(14), 0xf6efdc, FLAT, x - 0.95, 1.95, z - 0.8, { s: 0.30 }); k.add(new THREE.CylinderGeometry(0.16, 0.12, 0.12, 10), 0x6a6f72, METAL, x - 0.95, 1.68, z - 0.8);
  // at the foot of the wall a bed with a rim of stone
  k.add(box(4.3, 0.40, 0.24, 0.05), 0xa39a8a, FLAT, x - 6.9, 0.20, z - 1.34); for (const q of [-9.0, -4.86]) k.add(box(0.24, 0.40, 1.2, 0.05), 0xa39a8a, FLAT, x + q, 0.20, z - 0.76); k.add(thin(4.1, 0.05, 1.1), 0x4c3b2c, FLAT, x - 6.9, 0.32, z - 0.76);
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
const lowHouse = (i, w, d, h, door) => laneHouse({ w, d, h, tone: WALLS[i % 6], roof: i % 5 === 3 ? 'flat' : 'gable', tile: ROOFS[i % 7], boards: i % 2 ? 0.42 : 0, door, seed: 40 + i });

// the two boards on the pole at the foot of the steps, white on green and on blue, as they hang in every quarter of Tokyo
const GOTHIC = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP","Noto Sans JP",sans-serif';
const board = (name, w, h, draw) => once('steps board ' + name, () => { const o = mesh(new THREE.PlaneGeometry(w, h).rotateY(PI), stuckOn(new THREE.MeshStandardMaterial({ map: canvasTex(Math.round(w * 290), Math.round(h * 290), draw), roughness: 0.7 })), 0, 0, 0, false); o.receiveShadow = true; o.name = name; return o; });
const words = (g, list, x, y, size, step) => { g.fillStyle = '#f4f7f4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${size}px ${GOTHIC}`; [...list].forEach((c, i) => step ? g.fillText(c, x, y + i * step) : 0); if (!step) g.fillText(list, x, y); };
// one who runs, to the left, into a round white field: here one is safe
const refuge = () => board('the way to safety', 0.705, 0.82, (g, w, h) => { g.fillStyle = '#23805a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f7f4'; g.lineWidth = w * 0.022; g.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08);
  const u = w / 100, line = (d, pts) => { g.lineWidth = d * u; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u)); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#f4f7f4'; g.beginPath(); g.arc(43 * u, 19 * u, 6.6 * u, 0, 7); g.fill();
  line(11, [[48, 33], [54, 50]]); line(5.5, [[46, 31], [33, 36], [28, 45]]); line(5.5, [[49, 31], [62, 37], [70, 32]]); line(7, [[54, 51], [40, 57], [36, 70]]); line(7, [[55, 51], [66, 61], [79, 62]]); line(3, [[20, 76], [80, 76]]); words(g, '避難場所', w / 2, h * 0.845, w * 0.175); });
const quarter = (name) => board('the name of the quarter ' + name, 0.705, 1.655, (g, w, h) => { g.fillStyle = '#2b63a8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f7f4'; g.lineWidth = w * 0.022; g.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08); words(g, name, w / 2, h * 0.21, w * 0.60, h * 0.285); });

export function* steps(W, { x: X, z: Z, ry = PI / 4, roofs = 18, lots = [], flats = true }, seen = []) {
  const [back, backR = back] = [].concat(roofs);
  const s = Math.sin(ry), c = Math.cos(ry), at = (l, i) => ({ x: X + c * l + s * i, z: Z - s * l + c * i }), put = (o, l, y, i, r = 0, wet = true) => { const p = at(l, i); W.add(o, p.x, p.z, { y, ry: ry + r }); if (wet) seen.push(o); return o; }, spot = (l, y, i, r = 0, k = 1) => { const p = at(l, i); return [p.x, y, p.z, ry + r, k]; };      // (wet: it shows in the wet street; what stands high up does not, and is not drawn twice)
  put(flight(), 0, 0, 0); put(rails(), 0, 0, 0, 0, false); { const o = put(rails(true), 0, 0, 0); o.visible = false; o.userData.double = true; } yield; put(walls(), 0, 0, 0, 0, false); put(gap(), 0, 0, 0); yield; { const near = put(boulders(W.low), 0, 0, 0, 0, false), far = put(boulders(W.low, true), 0, 0, 0, 0, false); W.each((b, dt, t, head) => { near.visible = Math.hypot(head.x - X, head.z - Z) < 42; far.visible = !near.visible; }); } yield; for (const o of hanging()) { o.name = 'hanging green'; put(o, 0, 0, 0, 0, false); yield; }
  // the ground of every terrace, and of the hill's top
  const lawn = groundMat(PAINT.grass, { colour: 0x7c9a4c }); for (const [l0, l1, y, i0, i1] of [[OUT, G, 5.2, 2.7, 10.8], [OUT, G, 10.2, 10.9, 19], [-G, -14, 10.6, 15.2, 21], [HW + 1.6, OUT + 0.1, HT + 1.02, 16.4, LEN + 3], [-14, -HW - 0.8, HT + 2.68, LEN, LEN + 2.6], [HW + 0.5, G, HT, 18.9, 90], [-G, -HW - 0.5, HT, 20.9, 90]]) { const g = mesh(new THREE.PlaneGeometry(l1 - l0, i1 - i0).rotateX(-PI / 2), lawn, 0, 0, 0, false); g.name = 'hill'; g.userData.joins = true; const p = at((l0 + l1) / 2, (i0 + i1) / 2); W.add(g, p.x, p.z, { y: y - 0.02, ry }); }
  for (const [l0, l1, i0, y0, i1, y1] of [[HW + 1.9, OUT + 0.02, BOLD + 0.45, ridge(BOLD) - 0.36, 16.6, HT + 1.04], [-13.92, -HW - 0.85, PARA + 0.12, on(PARA) + 2.70, LEN, HT + 2.70]]) { const g = new THREE.PlaneGeometry(l1 - l0, Math.hypot(i1 - i0, y1 - y0)).rotateX(-PI / 2 - Math.atan2(y1 - y0, i1 - i0)), p = at((l0 + l1) / 2, (i0 + i1) / 2), o = mesh(g, lawn, 0, 0, 0, false); o.name = 'hill'; o.userData.joins = true; o.receiveShadow = true; W.add(o, p.x, p.z, { y: (y0 + y1) / 2, ry }); }
  { const g = mesh(new THREE.PlaneGeometry(HW * 2 + 1, 56).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 1 }), 0, 0, 0, false), p = at(0, LEN + 42); g.name = 'hill path'; W.add(g, p.x, p.z, { y: HT - 0.01, ry }); } yield;

  // ---- at the foot. The plastered house on the right is what throws the slanting shadow; on the left the white one, boards from top to bottom
  put(home({ w: 9.6, d: 15, h: 11.4, tone: 0xded8cc, trim: 0xe9e4d8, joints: 2.7, wins: [['f', -2.4, 8.3, 1.9, 2.0], ['f', 2.6, 9.0, 0.9, 0.9], ['l', -4.4, 8.4, 1.6, 1.6], ['f', -2.8, 2.8, 1.7, 1.8, 'bars']], pipe: [[4.72, -7.67], [-4.72, -7.67]], box: [[1.2, 5.6]], seed: 3 }), -HW - 6.0, 0, 5.7); put(gate(), 0, 0, 0);
  put(home({ w: WHITE[2], d: WHITE[3], h: 9.6, tone: 0xeeede6, trim: 0xf8f6ee, roof: 'gable', tile: 0x6d8fa2, boards: 0.36, wins: [['f', 1.4, 7.2, 2.4, 1.6, 'bars'], ['f', -2.2, 7.2, 1.1, 1.4], ['f', 0.8, 2.6, 2.6, 1.8, 'bars'], ['r', -2.2, 7.6, 1.0, 1.2]], pipe: [[-3.45, -4.2]], seed: 5 }), WHITE[0], 0, WHITE[1]); yield;
  { const k = new Kit(33), green = [], q = rng(71), Z = WHITE[1] - WHITE[3] / 2; k.at(WHITE[0], 0, Z, {}, () => { k.add(box(WHITE[2] + 0.2, 0.30, 1.4, 0.04), 0xb7b1a5, FLAT, 0, 0.15, -0.66); k.at(-1.75, 0, 0, {}, () => entrance(k, { tone: 0x5d7078, frame: 0xd8d6ce, cap: 0x7b98a6, y0: 0.3, lamp: -1 })); k.at(-3.12, 1.86, 0, {}, () => plate(k, { tone: 0x8f9498 })); k.at(2.42, 0, 0, {}, () => cooler(k, { y0: 0.3, up: 4.9 })); pots(k, -0.55, 1.5, { y0: 0.3, r: q, green }); });
    k.at(-HW - 2.0, 0, -3.5, {}, () => pots(k, -1.5, 0.85, { r: q, green, out: 0.4 })); const o = old(k.geo(0.18, 2.5), 0.75); o.name = 'front door'; o.userData.joins = true; put(o, 0, 0, 0); const g = potted(green, { seed: 4 }); put(g, 0, 0, 0); } yield;
  put(home({ w: 10.5, d: 8, h: 6.9, tone: 0xb9c6cc, trim: 0xf2efe8, roof: 'gable', tile: 0x5d6f86, boards: 0.36, wins: [['f', -2.6, 5.0, 2.6, 1.7, 'bars'], ['f', 2.4, 5.0, 1.7, 1.5], ['f', 2.6, 1.9, 2.4, 2.0], ['l', 0, 5, 1.5, 1.4]], pipe: [[5.2, -4.2]], seed: 4 }), -21.6, 0, 6.6);
  put(home({ w: 10, d: 5.6, h: 6.6, tone: 0xe9dfcc, trim: 0xf6f2e8, roof: 'gable', tile: 0x8f5f4c, boards: 0.36, wins: [['f', 2.2, 4.8, 2.6, 1.7, 'bars'], ['f', -2.6, 4.8, 1.7, 1.5], ['f', -2, 1.9, 2.4, 2.0]], pipe: [[-4.9, -3.0]], seed: 6 }), 22.4, 0, -0.5); yield;
  put(home({ w: 9, d: 8, h: 9.2, tone: 0xe2d8c8, trim: 0xf4f0e6, wins: [['f', -2.4, 7.0, 2.2, 1.7, 'bars'], ['f', 2.2, 7.0, 1.7, 1.5], ['f', -2.2, 3.4, 2.2, 1.7], ['f', 2.4, 3.2, 1.7, 1.5]], pipe: [[4.4, -4.2]], seed: 10 }), -33.4, 0, 6.8); put(home({ w: 11, d: 8, h: 6.8, tone: 0xc9b8a4, roof: 'gable', tile: 0x54647a, boards: 0.36, wins: [['f', -2.6, 4.9, 2.6, 1.7], ['f', 2.8, 4.9, 1.7, 1.5, 'bars'], ['f', 0, 1.9, 2.4, 2.0]], seed: 11 }), -46, 0, 6.8); put(home({ w: 10, d: 5, h: 6.0, tone: 0xdfe2de, roof: 'gable', tile: 0x84604e, wins: [['f', -2.4, 3.9, 2.4, 1.6], ['f', 2.4, 3.9, 1.7, 1.5]], seed: 12 }), -24, 10.6, 18.0, 0, false);
  // on the ledges and at the top: small houses and, behind them, blocks of flats that the light eats up
  put(home({ w: 9, d: 6, h: 5.8, tone: 0xdcd6ca, roof: 'gable', tile: 0x5c6c7c, wins: [['f', -2, 3.8, 2.2, 1.5, 'bars'], ['f', 2, 3.8, 1.6, 1.4]], seed: 8 }), 20.4, 5.2, 7.4, 0, false);
  put(home({ w: 6.6, d: 5.4, h: 5.4, tone: 0xd9e0e4, roof: 'gable', tile: 0x7a5648, boards: 0.34, wins: [['f', -1.8, 3.6, 2.0, 1.5], ['f', 1.8, 3.6, 1.5, 1.4, 'bars']], seed: 9 }), 16.4, 10.2, 14.6, 0, false); yield;
  if (flats) { const B = new Blocks({ seed: 8 }), S = 0.86; for (const [l, i, w, h, d, sort, col] of [[11, 52, 17, 20, 11, FLATS, 0xe4ddd0], [-9.5, 58, 14, 27, 12, PUNCH, 0xcfc4b6], [27, 60, 19, 24, 11, FLATS, 0xb98a72], [-26, 53, 20, 16, 10, FLATS, 0xe2e2de], [3, 80, 24, 33, 13, FLATS, 0xe9e4da], [-42, 62, 15, 24, 11, RIBBON, 0xd6d8d6], [45, 56, 14, 17, 11, PUNCH, 0xc9b8a6], [-59, 60, 22, 28, 12, FLATS, 0xd8c8b4], [-79, 54, 16, 18, 11, PUNCH, 0xe6e2da], [63, 62, 20, 30, 12, FLATS, 0xe0dcd4], [84, 58, 15, 19, 11, RIBBON, 0xc4bcb2], [-98, 64, 18, 26, 12, FLATS, 0xb79a86]]) { const p = at(l, i); B.at(p.x, p.z, ry + PI + (B.r() - 0.5) * 0.24, { y: HT, s: S }).mid(w / S, d / S, h / S, { sort, col }); }
    W.add(B.mesh('flats', { lit: 0.02, air: 0.9, gain: 1.28, ground: HT })); }
  [[8.4, 30.2, 1, 2], [-12.4, 33, 3, 1], [19, 30.4, 5, 2], [-22, 29, 4, 2], [-34, 28, 0, 2], [30, 28, 2, 1]].forEach(([l, i, k, fl]) => put(makeHouse({ seed: k + 1, style: k, floors: fl, far: true }), l, HT, i, PI, false)); yield;

  // ---- small things in front: the mirror, poles with their boards and a lamp, the barrier at the top
  const t = new Kit(16);
  for (const x of [-1.5, 1.5]) t.add(tube([[x - 0.8, HT, LEN + 3], [x - 0.8, HT + 1.5, LEN + 3], [x - 0.5, HT + 1.8, LEN + 3], [x + 0.5, HT + 1.8, LEN + 3], [x + 0.8, HT + 1.5, LEN + 3], [x + 0.8, HT, LEN + 3]], 0.07, 26, 7), 0xd8d4c4, METAL);
  // the boards on the left pole: the way to where one is safe, and the quarter's name
  const px = HW + 1.5, pz = -1.7; t.add(box(0.72, 0.84, 0.08, 0.02), 0x23805a, FLAT, px, 3.9, pz - 0.30); t.add(box(0.72, 1.68, 0.08, 0.02), 0x2b63a8, FLAT, px, 2.6, pz - 0.30);
  t.add(tube([[px, 6.6, pz], [px - 0.8, 6.9, pz - 0.1], [px - 1.5, 6.9, pz - 0.1]], 0.05, 12, 6), IRON, METAL); t.add(box(1.7, 0.2, 0.34, 0.05), 0xdfe3e2, METAL, px - 2.0, 6.86, pz - 0.1); t.add(box(1.5, 0.06, 0.2, 0.02), 0xffffff, FLAT, px - 2.0, 6.74, pz - 0.1);
  const small = craft(t.geo(0, 1)); small.name = 'stairs things'; put(small, 0, 0, 0); for (const [o, y] of [[refuge(), 3.9], [quarter('須賀町'), 2.6]]) put(o, px, y, pz - 0.345); put(makeCornerMirror({}), -HW - 4.9, 0, -4.6, PI); yield;
  // (UP: how high they hold on to the plastered house. High: whoever stands on the steps is never seen with a wire across the face)
  const UP = 10.6, P = [[px, 0, pz], [HW + 1.5, on(BOLD) + 0.3, BOLD - 0.9], [-HW - 4.9, UP - 8.0, -2.3], [HW + 2.6, HT + 1, 23], [-HW - 2.8, HT, 25.6]]; P.forEach(([l, y, i], n) => { if (n !== 2) put(makeUtilityPole({ seed: 1 }), l, y, i); });
  { const k = new Kit(18), [l, , i] = P[2]; k.add(box(0.16, 1.3, 0.14, 0.02), IRON, METAL, l, UP - 0.35, -1.88); for (const y of [UP, UP - 0.7]) { k.add(thin(0.09, 0.09, 0.5), IRON, METAL, l, y - 0.12, -2.1); k.add(new THREE.CylinderGeometry(0.07, 0.10, 0.20, 9), 0xf2f0ea, FLAT, l, y, i); } const o = craft(k.geo(0)); o.name = 'wires on the wall'; put(o, 0, 0, 0); }      // (the third holds on to the house)
  { const w = (a, b, da = 0, db = da) => { const p = at(P[a][0], P[a][2]), q = at(P[b][0], P[b][2]); return [[p.x, P[a][1] + 8.0 - da, p.z], [q.x, P[b][1] + 8.0 - db, q.z]]; }, far = (a, l, i, y) => { const p = at(P[a][0], P[a][2]), q = at(l, i); return [[p.x, P[a][1] + 8.0, p.z], [q.x, y, q.z]]; }; const o = wires([w(0, 2), w(0, 2, 0.7), w(0, 1), w(0, 1, 0.7), w(1, 2, 0.3, 0.2), w(1, 3), w(1, 3, 0.7), w(3, 4), w(3, 4, 0.7), w(2, 4), far(2, -16.6, 2.5, 7.4), far(0, 34, -2, 8.4), far(1, -HW - 1.2, 8, 11.6), far(0, 8.6, -1.9, 7.4), far(3, 40, 24, HT + 8), far(4, -44, 24, HT + 8)], { sag: 0.8, w: 0.034 }); W.add(o); seen.push(o); } yield;

  // ---- what grows. FOOT: on the strip left of the steps, in the bed by the garden wall, behind that wall and between the houses; never on the way
  const r = rng(23), bush = shrubs(), plant = (o, list, { wet = true, ...k } = {}) => { const m = list.length ? plantOut(W, o, list.map(a => spot(...a)), { hard: false, ...k }) : []; if (wet) seen.push(...m); return m; }, some = (list, k) => bush.forEach((o, q) => plant(o, list.filter((_, i) => i % bush.length === q), k));
  const earth = (z) => 0.32 + (z + 0.1) / (BOLD + 0.5) * (on(BOLD) + 0.15), FOOT = [[6.3, 0.6, 0.62, 0.1], [5.7, 1.3, 0.5, -0.1], [6.5, 1.9, 0.78, -0.2], [5.65, 2.5, 0.62, 0.15], [6.3, 3.2, 0.88, 0.1], [5.6, 3.9, 0.66, -0.15], [6.5, 4.6, 1.0, -0.25], [5.7, 5.1, 0.72, 0.2], [6.3, 5.9, 1.02, 0.05], [5.6, 6.5, 0.74, -0.1], [6.45, 7.2, 1.12, -0.2], [5.7, 7.8, 0.84, 0.12], [6.2, 8.5, 1.12, 0]];
  { const g = heap(FOOT.map(([l, z, R, h]) => [l, earth(z) + R * 0.62, z, R, h]), { seed: 8, hue: 0.17, near: 13 }); g.name = 'green by the steps'; put(g, 0, 0, 0); } plant(fern({ seed: 2, kind: 'sword' }), [0.8, 1.9, 2.75, 3.6, 4.5, 5.3, 6.3, 7.2].map((z, i) => [5.05 + 0.12 * (i % 2), earth(z), z, i * 2.1, 1.35 + 0.3 * (i % 3)]), { wet: false, shadow: false }); yield;
  { const g = heap([[-11.35, 0.62, -3.68, 0.46, 0.1], [-12.05, 0.70, -3.62, 0.52, -0.15], [-12.85, 0.60, -3.70, 0.46, 0.2], [-13.6, 0.72, -3.64, 0.55, -0.1], [-14.45, 0.64, -3.68, 0.50, 0.05], [-11.9, 2.55, -2.2, 0.72, -0.2], [-12.5, 2.2, -2.1, 0.55, -0.1], [-14.3, 2.5, -2.2, 0.68, 0.1], [-13.8, 2.1, -2.1, 0.5, 0]], { seed: 9, hue: 0.17, near: 13 }); g.name = 'green by the gate'; put(g, 0, 0, 0); }
  some([[14.95, 0, 0.9, 0, 0.9], [16.75, 0, 1.0, 2, 1.0]], { apart: true }); plant(broad({ kind: 'garden', seed: 4, hue: 0.30 }), [[15.75, 0, 1.55, 1, 0.98]], { apart: true }); yield;
  { const L = []; for (let i = 0; i < 6; i++) { const z = PARA + 1.2 + i * 1.8, y = on(z) + 2.6; L.push([-HW - 1.35 - r() * 0.4, y, z, r() * TAU, 0.75 + r() * 0.5]); } some(L, { wet: false, apart: true }); }
  { const B = []; for (let i = 0; i < 14; i++) { const e = r(), left = i % 3 !== 0, [z, y] = left ? (e < 0.42 ? [3.2 + r() * 1.2, 5.2] : e < 0.8 ? [11.3 + r() * 1.4, 10.2] : [19.8 + r() * 2, HT]) : (e < 0.6 ? [15.6 + r() * 1.6, 10.6] : [21.8 + r() * 1.6, HT]), l = 15.4 + Math.pow(r(), 1.4) * 18; B.push([left ? l : -l, y, z, r() * TAU, 1.2 + r()]); } some(B, { wet: false, light: true }); } yield;      // (these do not show in the wet street: too high up)
  // (on the right close by only at the very top: lower down they would throw their shade over the lit half of the steps)
  plant(broad({ kind: 'oak', seed: 2, hue: 0.17 }), [[HW + 4.6, HT + 1, 21.5, 3, 0.80], [-HW - 3.6, HT + 2.6, 22.4, 4, 0.84]], { wet: false, apart: true }); yield;
  plant(broad({ kind: 'oak', seed: 8, hue: 0.15 }), [[9.6, on(12) + 4.4, 13.4, 5, 0.60], [27, 5.2, 5, 0.6, 0.80], [-14.6, 10.6, 17.4, 1.7, 0.75], [-9.8, HT + 2.2, 20.6, 0.5, 0.78]], { wet: false, light: true }); yield;
  plant(farBroad('oak', undefined, { hue: 0.17 }), [[-34, 10.6, 17.6, 2, 0.86], [6.6, HT, 38, 3, 0.95], [-28, HT, 24, 4, 0.95], [-39.6, 0, 3, 3, 0.95]], { wet: false, shadow: false }); plant(farBroad('keyaki', undefined, { hue: 0.33 }), [[-7.6, HT, 44, 0, 0.80], [-19, HT, 24, 1, 0.66], [23, HT, 24, 1, 0.72], [-44, HT, 25, 0, 0.80]], { wet: false, shadow: false });
  // a cherry in full flower leans over the parapet where the plastered house ends, a second one stands across from it, higher up: what lies on the steps comes from them
  plant(cherry({ seed: 3, height: 8.6, hue: 0.07, wide: 8.4 }), [[-HW - 2.5, on(14.4) + 2.5, 14.9, 2.2, 1.0]], { wet: false, shadow: false }); plant(cherry({ seed: 2, height: 7.5, hue: 0.05 }), [[HW + 3.2, HT + 1, 18.6, 0.6, 1.0]], { wet: false, shadow: false }); yield;
  // the flank of the plastered house: a creeper that has come over the parapet, the gas pipe with its meter, two vents with the black under them
  { const c = climber({ w: 10.5, h: 7.4, seed: 6, thick: 34, turn: 0.05, name: 'creeper on the wall' }); put(c, -HW - 1.18, 4.4, 8.6, PI / 2, false); const k = new Kit(35), X = -HW - 1.2, S = 0xcfc8ba; k.add(tube([[X + 0.12, 2.4, 1.0], [X + 0.12, 6.6, 1.0], [X + 0.12, 6.8, 1.2], [X + 0.12, 6.8, 3.3]], 0.05, 20, 7), S, METAL); k.add(box(0.30, 0.62, 0.46, 0.04), 0xd8d4c8, METAL, X + 0.16, 4.2, 0.55); k.add(box(0.05, 0.2, 0.26, 0.01), 0x59636c, METAL, X + 0.33, 4.3, 0.55); for (const [y, z] of [[7.4, 2.2], [7.4, 4.6]]) { k.add(box(0.34, 0.34, 0.40, 0.05), 0xe2ded4, METAL, X + 0.16, y, z); k.add(thin(0.04, 1.7, 0.24), 0xa9a08f, FLAT, X + 0.03, y - 1.0, z); } const o = old(k.geo(0.18, 2), 0.75); o.name = 'pipes on the wall'; put(o, 0, 0, 0, 0, false); } yield;
  // boughs over the plastered house's front that no picture shows: what is seen of them is their shade on the wall
  { const r = rng(83), L = []; for (let i = 0; i < 15; i++) { const f = i / 14; L.push([(f - 0.5) * 6.4 + (r() - 0.5), Math.sin(f * 5.2) * 0.9 + (r() - 0.5) * 1.3, (r() - 0.5) * 0.9, 0.36 + 0.34 * r()]); } const o = mesh(once('steps shade boughs', () => crown(L, { seed: 9, leaf: 0.5, light: W.low }).geo), once('steps unseen', () => { const m = leaves(0.05).clone(); m.colorWrite = m.depthWrite = false; return m; })); o.name = 'leaf shade'; o.receiveShadow = false; put(o, -15.6, 15.0, -6, 0, false); }
  // the light up there, into which the last steps go: behind them, and a breath of it before them
  for (const [z, y, w, h, a] of [[LEN + 9, HT + 3.5, 46, 20, 0.62], [LEN + 1.5, HT + 1.6, 26, 9, 0.24]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(PI), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffeedd, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.name = 'light up there'; o.renderOrder = 4; put(o, 0, y, z, 0, false); } yield;
  // and far up, late in the spring, the last two cherry trees in flower
  plant(cherry({ seed: 1, hue: 0.02 }), [[15.5, HT, 23.5, 0, 0.90], [-23.6, HT, 23.4, 2, 0.94]], { wet: false, light: true }); yield;

  // ---- behind whoever stands here: the low houses along the way that leads to the foot
  const stood = [];      // (no two of them share a wall or an eave: whichever comes later is built a little smaller, or not at all)
  const fit = (x, z, w, d, turned) => { for (let k = 1; k > 0.7; k -= 0.07) { const a = (turned ? d : w) * k / 2 + 0.62, b = (turned ? w : d) * k / 2 + 0.62; if (stood.every(([X, Z, A, B]) => Math.abs(X - x) > A + a || Math.abs(Z - z) > B + b)) { stood.push([x, z, a, b]); return k; } } return 0; };
  const sides = [[1, back, rng(61)], [-1, backR, rng(62)]]; let i = 0;      // (each side draws its own numbers: change one and the other stays)
  for (let z = -11.5; z > -Math.max(back, backR) - 6; z -= 9.4) for (const [e, deep, q] of sides) if (deep && -z < deep + 6) for (let n = 0; n < 4; n++) { const w = 6.6 + q() * 2.6, d = 6 + q() * 1.6, h = 4.6 + (q() < 0.5 ? 0 : 2.2) + q() * 0.8, x = e * (14.4 + n * 10.2 + q() * 1.6), v = z + (q() - 0.5) * 2, p = at(x, v), free = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => { const t = at(x + a * w / 2, v + b * d / 2); return W.gap(t.x, t.z) > 1.9; }); i++;
    if (!free || !W.clear(p.x, p.z, { hw: w / 2 + 0.5, hd: d / 2 + 0.7, H: h + 1.2, ry })) continue; const k = fit(x, v, w, d, i % 3 === 0); if (!k) continue; put(lowHouse(i, w * k, d * k, h, e > 0 ? (i % 3 ? 'f' : 'l') : i % 3 ? 'b' : 'r'), x, 0, v, e > 0 ? (i % 3 ? 0 : PI / 2) : (i % 3 ? PI : -PI / 2), !n); yield; }      // (every door looks at whoever comes up the lane)
  { const q = rng(67); for (const [l, z, turn = 1, y = 0] of lots) { const w = 6.8 + q() * 2.2, d = 6 + q() * 1.4, h = 4.6 + (q() < 0.4 ? 0 : 2.2) + q() * 0.8, k = fit(l, z, w, d, turn % 2 !== 0); i++; if (!k) continue; put(lowHouse(i, w * k, d * k, h, 'f'), l, y, z, turn * PI / 2, false); yield; } }
  return { at, HT, LEN, inHouse: (x, z) => { const a = x - X, b = z - Z, l = c * a - s * b, i = s * a + c * b; return stood.some(([L, I, A, B]) => Math.abs(L - l) < A + 0.4 && Math.abs(I - i) < B + 0.4); } };
}
