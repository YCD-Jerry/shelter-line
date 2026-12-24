// The evening after she woke: the head of the shrine's steps. The gate stands over her, the steps go down under her feet between
// two rows of lanterns, and between the cedars lies the whole round lake with the sunset in it. Her little sister stands beside
// her. She calls out her wish; a ring runs over the water, birds rise, leaves come down, and it is quiet again.
// Bright: the water and the sky over it. Quiet: the cedars, dark. One accent: the vermilion gate.
//   yield* wish(W, b0, b1, { shout })      shout: the beat at which she calls
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { oldTorii } from 'places/oldgate.js';
import { oldLantern, paleSteps } from 'places/drystone.js';
import { sugi } from 'places/conifers.js';
import { spot, vale } from 'places/vale.js';
import { MAP } from 'places/itomori.js';
import { person } from 'places/folk.js';
import { mitsuha } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { birds } from 'places/city.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { swardMat } from 'places/sward.js';
import * as M from 'models/plants.js';
import { sheet, grass, wave, rng, smooth, lerp, posAt, PI, TAU } from 'places/land.js';

const EDGE = 2.6, N = 24, RISE = 0.165 * LIFE, TREAD = 0.52 * LIFE, FALL = RISE / TREAD, WIDE = 4.6 * LIFE;
// the same plant, darker: it stands in the shade, the sun behind it
const dim = (o, c) => { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setRGB(...c); } }); return o; };
export function* wish(W, B0, B1, { shout = (B0 + B1) / 2 } = {}) {
  // u: metres on from where the line stops, v: to the right
  const O = posAt(B1), at = (u, v) => [O.x + u, O.z + v], r = rng(23), off = (x, z) => { const u = x - O.x, v = z - O.z; return Math.hypot(Math.max(0, u - 8, -46 - u), v); };
  const F = yield* spot(O.x, O.z, { s: 40, r: -250, up: 140, way: 0, bear: Math.atan2(MAP.lake.r + 250, MAP.lake.s - 40), off }), DEEP = MAP.lake.y - F.y0;
  const H = (x, z) => { const u = x - O.x, v = z - O.z, a = Math.abs(v), d = Math.max(0, u - EDGE), n = wave(x, z, 0.11, 3), side = smooth((a - WIDE / 2 - 0.6) / 5);
    const own = -FALL * d + side * (0.5 + 1.1 * n - 0.10 * d) - 0.35 * Math.max(0, a - 13) * smooth((u + 10) / 26) - 0.06 * smooth(d / 0.5) * (1 - side); return lerp(own, F.h(x, z), smooth((off(x, z) - 46) / 50)); };
  const C = [0x4a6234, 0x35502f, 0x7a6a3a, 0x5a4636].map(c => new THREE.Color(c)), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.13, 4) - 0.4) * 4)).lerp(C[2], 0.7 * smooth((wave(x, z, 0.21, 8) - 0.62) * 6)).lerp(C[3], 0.6 * smooth((wave(x, z, 0.33, 2) - 0.6) * 5));
  { const [cx, cz] = at(8, 0); sheet(W, { x0: cx - 88, z0: cz - 88, w: 176, d: 176, step: 1.6, h: H, tone, mat: swardMat('', true), name: 'the hill of the shrine' }); } yield;
  // the paved floor before the gate, worn slabs, moss between them
  { const L = 44, W0 = WIDE + 3.2, g = groundMat(`{ vec2 q = p, s = vec2(3.1, 2.1), i = floor(q / s); q.x += 1.5 * mod(i.y, 2.0); i = floor(q / s); vec2 f = fract(q / s) * s, m = min(f, s - f); float j = min(m.x, m.y), id = gH(i + 0.5); vec3 st = c * mix(vec3(0.80, 0.79, 0.84), vec3(1.08, 1.04, 1.0), id) * (0.86 + 0.20 * gN(p * 1.4) + 0.08 * gN(p * 8.0) * fine); c = mix(st, vec3(0.15, 0.20, 0.07), smoothstep(0.17, 0.05, j + 0.10 * gN(p * 2.4) - 0.03) * 0.85); rough = 0.8; }`, { colour: 0xb4aa9c, name: 'shrine paving' });
    const [x, z] = at(EDGE - L / 2, 0), o = mesh(new THREE.PlaneGeometry(L, W0).rotateX(-PI / 2), g, 0, 0, 0, false); o.receiveShadow = true; o.name = 'paving'; W.add(o, x, z, { y: 0.03 }); }
  way(W, B0 - 1, B1, { kind: 'stone' }); yield;
  // the steps, two flights and a landing between them, down into the wood
  for (const [k, u] of [[0, EDGE], [1, EDGE + N * TREAD + 5]]) { const s = paleSteps({ n: N, w: 4.6, rise: 0.165, tread: 0.52, moss: 0.3, seed: 2 + k, colour: 0x9a9088 }), [x, z] = at(u + N * TREAD, 0); s.scale.setScalar(LIFE); W.add(s, x, z, { y: -N * RISE * (k + 1), ry: PI / 2 }); }
  // from above one sees no riser: the worn front edge of every step catches the low sun, that is what tells them apart
  { const E = []; for (const [k, u] of [[0, EDGE], [1, EDGE + N * TREAD + 5]]) for (let i = 0; i < N; i++) { const [x, z] = at(u + (i + 1) * TREAD - 0.07, 0); E.push([x, -(k * N + i) * RISE - RISE + 0.012 + RISE, z, 0, 1]); } const o = mesh(new THREE.BoxGeometry(0.15, 0.05, WIDE * 0.985), new THREE.MeshStandardMaterial({ color: 0xffe2c0, roughness: 0.7 }), 0, 0, 0, false); o.name = 'worn edges'; W.many(o, E, { shadow: false }); }
  { const [x, z] = at(EDGE + N * TREAD + 2.5, 0), o = mesh(new THREE.BoxGeometry(5.1, 2, WIDE + 1.4), new THREE.MeshStandardMaterial({ color: 0xa2968a, roughness: 0.9 }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'landing'; W.add(o, x, z, { y: -N * RISE - 1 }); } yield;
  // the gate: we stand before it, it frames the lake
  { const g = oldTorii({ height: 5, width: 0.94, stout: 1.35, peel: 0.2, seed: 3, glow: 0.10 }), [x, z] = at(EDGE - 1.6, 0); g.scale.setScalar(2.35); W.add(g, x, z, { ry: -PI / 2 }); }
  // lanterns down both sides of the steps, a small flame in each
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const u = EDGE + 3 + i * 6.4, v = s * (WIDE / 2 + 1.5), [x, z] = at(u, v), o = oldLantern({ height: 2.0, moss: 0.4, light: 0.9, seed: 1 + (i + (s > 0 ? 2 : 0)) % 4 }); o.scale.setScalar(1.7); W.add(o, x, z, { y: H(x, z) - 0.1, ry: PI / 2 * -s + 0.1 * i }); } yield;

  // ---- the wood: cedars left and right, dark before the light. None stands between us and the water
  const eye = [-15, 9], SLOPE = (DEEP - eye[1]) / (MAP.lake.r + 250 - MAP.lake.R + 40), hides = (x, z, h) => { const u = x - O.x - eye[0], v = Math.abs(z - O.z); return u > 0 && v < u * 0.70 && H(x, z) + h > eye[1] + SLOPE * u * 0.94; };
  const kinds = [1, 2, 3].map(n => sugi({ seed: n, height: 24, bole: 0.22, wide: 4.4, rich: 1.3, colour: [0x2f5a44, 0x2a4f42, 0x3a6040][n - 1] })), T = [[], [], []], stand = (u, v, k, i) => { const [x, z] = at(u, v); if (hides(x, z, 24 * k)) return; T[i % 3].push([x, H(x, z) - 0.5, z, i * 2.1, k]); };
  [[-3, -13, 1.05], [3, -16.5, 1.2], [-2, 14, 1.1], [5, 17.5, 1.15], [11, -21, 1.0], [13, 22.5, 1.05], [20, -27, 1.1], [23, 29, 1.0], [30, -35, 1.05], [32, 37, 1.1], [-12, -12.5, 1.1], [-11, 13.5, 1.0]].forEach(([u, v, k], i) => stand(u, v, k, i));
  for (let i = 0; i < 170; i++) { const u = -20 + r() * 88, s = r() < 0.5 ? -1 : 1, v = s * (16 + r() * 56), [x, z] = at(u, v), k = 0.75 + r() * 0.45; if (T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 5.6))) continue; stand(u, v, k, i); }
  kinds.forEach((o, i) => W.many(o, T[i])); yield;
  { const A = [[], []]; for (let i = 0; i < 170; i++) { const u = -14 + r() * 50, s = r() < 0.5 ? -1 : 1, v = s * (WIDE / 2 + 2.6 + r() * 9), [x, z] = at(u, v); if (hides(x, z, 1.4) || i % 5 === 0 && u < 6) continue; A[i % 5 ? 1 : 0].push([x, H(x, z) - 0.15, z, r() * TAU, 0.6 + r() * 0.6]); } W.many(dim(M.makeBush({ seed: 2 }), [0.34, 0.36, 0.30]), A[0], { shadow: false }); W.many(M.makeSilverGrass({ seed: 1 }), A[1], { shadow: false }); }
  { const src = [1, 2, 3].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 18 }).children[0]), [cx, cz] = at(8, 0); grass(W, src, { x0: cx - 30, z0: cz - 26, w: 60, d: 52, tone, h: H, kinds: [[1.4, 0.9], [1.5, 1.7]], bright: 1.9, keep: (x, z) => { const a = Math.abs(z - O.z); return a < WIDE / 2 + 1.9 || x - O.x < EDGE && a < WIDE / 2 + 2.2 ? 0 : a < 8 ? 1 : 2; } }); } yield;

  // ---- the lake: the ring that runs out from the near shore when she has called
  const ring = { value: -1 };
  yield* vale(W, F, { h: H, warm: true, span: [B0, B1], open: (x, z) => hides(x, z, 25), air: { clear: 160, reach: 1300, most: 0.62, deep: 40, shade: 0.35 }, wat: { deep: 0x5a4a86, clear: 0.4, ripple: 0.03, haze: [500, 1500, 0.4] } });
  { const [x, z] = at(MAP.lake.r + 250, 0), o = new THREE.Mesh(new THREE.CircleGeometry(MAP.lake.R * 0.97, 96).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: { t: ring }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true,
      vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 v; void main() { v = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
      fragmentShader: `#include <clipping_planes_pars_fragment>\nvarying vec2 v; uniform float t; void main() {\n#include <clipping_planes_fragment>\n float d = length(v - vec2(${(-MAP.lake.R * 0.72).toFixed(1)}, 0.0)), s = 0.0; for (int i = 0; i < 4; i++) { float R = (t - float(i) * 0.075) * 620.0; if (R > 0.0) s += smoothstep(9.0 + R * 0.02, 0.0, abs(d - R)) * (1.0 - 0.18 * float(i)); } gl_FragColor = vec4(vec3(1.0, 0.72, 0.48) * s * 0.85 * smoothstep(1.0, 0.45, t), 1.0); }` }));
    o.name = 'the ring on the water'; o.renderOrder = 2; W.add(o, x, z, { y: DEEP + 0.5 }); W.each((b) => { ring.value = (b - shout - 0.5) / 3.6; o.visible = ring.value > 0 && ring.value < 1; }); } yield;

  // ---- she and her sister, before their first step down; when she calls, she puts her hands round her mouth
  const calls = (b) => b > shout && b < shout + 2.4, be = (o, u, v, ry, when) => { const [x, z] = at(u, v); o.scale.setScalar(LIFE); W.add(o, x, z, { y: 0.03, ry }); if (when) W.each((b) => { o.visible = when(b); }); return o; };
  be(mitsuha({ look: 'winter', pose: 'stand' }), EDGE - 0.7, 1.9, PI / 2 - 0.12, (b) => !calls(b)); be(mitsuha({ look: 'winter', pose: 'shout' }), EDGE - 0.6, 1.9, PI / 2 - 0.12, calls);
  be(person({ who: 'kidF', pose: 'stand', hair: 'girl', a: 0xf0e8e0, b: 0xc84a5a, print: 0, seed: 4 }), EDGE - 1.2, 3.35, PI / 2 - 0.45);
  // ---- the answer: birds out of the cedars on both sides, leaves that come down past the gate
  for (const [u, v, n, d] of [[34, -20, 14, 0.7], [44, 17, 12, 1.0], [26, 24, 9, 1.3]]) { const [x, z] = at(u, v), o = birds(W, x, z, { n, colour: 0x3a2c44, seed: n, y: H(x, z) + 12 }); o.scale.setScalar(2.2); W.at(shout + d, () => o.fly()); }
  const leaves = motes(W, { colour: 0xffb070, seed: 6, size: 0.16, op: 0.9, add: false }); for (let i = 0; i < 6; i++) { const [x, z] = at(EDGE + 1 + r() * 9, (r() - 0.5) * 18); W.at(shout + 0.5 + i * 0.22, () => leaves.burst(x, 6 + (i % 3) * 1.5, z, 10)); }
  yield;
}
