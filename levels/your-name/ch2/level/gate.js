// The old gate among the cedars, and a whole day over it: the first thing one sees of the village. One looks up at it from the
// left below, and the picture stays as it is while noon, evening and deep night go by, a step with every tap.
//
// The line runs on all the while. So the gate, its wall, its lanterns and the wood are a stage of their own that goes along
// with the camera, all but an eighth of the way: they come a little nearer and no more. Only the stones underfoot pass by.
//   yield* gate(W, b0, b1, { k })        k(beat): how much of the day is gone, 0..1 (ticks.js)
import * as THREE from 'three';
import { Kit, craft, box, mesh, once, rng, smooth, PAINT as FLAT } from 'models/core.js';
import { oldTorii } from 'places/oldgate.js';
import { oldLantern, dryWall, paleSteps } from 'places/drystone.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { leafy } from 'places/canopy.js';
import { sugi } from 'places/conifers.js';
import { swardMat } from 'places/sward.js';
import { corners, sheet, wave, PI } from 'places/land.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';

const GOES = 0.88, FV = 1.109, FH = 1.97;                                 // how much of the way the stage goes along; the picture's height and width a metre before the lens
export function* gate(W, B0, B1, { k = () => 0, from = 0, mid = 7.5 } = {}) {
  const r = rng(4), c = poseAt(focusAt(mid, false), 0, mid, false), a = Math.atan2(c.t[0] - c.p[0], c.t[2] - c.p[2]), S = new THREE.Group(), f0 = focusAt(mid, false, {}), o = { x: c.p[0], z: c.p[2] }; S.name = 'the gate and its wood';
  // on the stage: z into the picture, x to the LEFT. at(sx, d): d metres from the lens, sx across the picture (0 left, 1 right)
  const at = (sx, d) => [-(sx - 0.5) * FH * d, d], put = (m, sx, d, y = 0, ry = 0, s = 1) => { const [x, z] = at(sx, d); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); S.add(m); return m; };
  // ---- the gate: the right post nearer than the left one, so that its beams climb to the right
  const R = at(0.635, 84), Q = at(0.375, 126), wide = Math.hypot(R[0] - Q[0], R[1] - Q[1]), turn = Math.atan2(R[1] - Q[1], -(R[0] - Q[0])), high = wide * 0.90, base = 6.4, m = wide / 4.7;
  // (one looks steeply up at it: its posts draw together toward the top, and it leans a little out of the upright, as in a picture taken from the lower left)
  const g = oldTorii({ height: 5, width: 0.94, text: '宮水神社', seed: 3 }); g.traverse(q => { if (!q.isMesh) return; const G = q.geometry = q.geometry.clone(), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.034 * p.getY(i))); G.computeBoundingSphere(); });
  g.position.set((R[0] + Q[0]) / 2, base, (R[1] + Q[1]) / 2); g.rotation.set(0, PI + turn, -0.05, 'YXZ'); g.scale.set(m * 1.05, high / 5, m * 1.4); S.add(g); yield;
  // ---- the pale steps up to it, and the rough wall on the right with the lantern on it. All of it twelve times as large as life
  { const st = paleSteps({ n: 6, w: 7.4, rise: 0.092, tread: 0.30, moss: 0.35, sides: false, seed: 2, colour: 0xc4bccb }); st.scale.setScalar(12); st.position.set(at(0.47, 76)[0], 0, 74); st.rotation.y = PI; st.name = 'steps'; S.add(st);
    const A = at(0.635, 74), B = at(1.14, 56), len = Math.hypot(B[0] - A[0], B[1] - A[1]), w = dryWall({ L: len / 11, h: 1.15, t: 0.8, seed: 4 }); w.scale.setScalar(11); w.position.set((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2); w.rotation.y = PI - Math.atan2(B[1] - A[1], B[0] - A[0]); w.name = 'rough wall'; S.add(w); }
  put(oldLantern({ height: 2.0, seed: 2, moss: 0.4 }), 0.712, 88, 11.4, 0.3, 11).name = 'lantern'; put(oldLantern({ height: 2.0, seed: 5, moss: 0.6 }), 0.262, 130, base - 3.2, 0.2, 9.5).name = 'lantern'; yield;
  // the ground it all stands on: a bank of grass and fern that rises from the paving, higher at the right behind the wall
  { const e = new THREE.PlaneGeometry(700, 230, 90, 40).rotateX(-PI / 2).translate(0, 0, 200), p = e.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), sx = 0.5 - x / (FH * z), right = smooth((sx - 0.63) / 0.05), side = smooth((0.20 - sx) / 0.06); p.setY(i, -0.6 + (base + 0.4 + 2.2 * side) * smooth((z - (side ? 92 : 97)) / 14) + 6.4 * right * smooth((z - 74 + 40 * Math.max(0, 1 - right)) / 6) + 0.5 * Math.sin(x * 0.21) * Math.sin(z * 0.17)); const v = 0.75 + 0.5 * wave(x, z, 0.12, 3); C[i * 3] = 0.12 * v; C[i * 3 + 1] = 0.22 * v; C[i * 3 + 2] = 0.075 * v; }
    e.setAttribute('color', new THREE.BufferAttribute(C, 3)); e.computeVertexNormals(); const q = new THREE.Mesh(e, swardMat('', false)); q.name = 'bank'; S.add(q); } yield;
  // ---- the wood: tall cedars at the left out of the picture, one behind the gate, lower ones through it, a mountain far off
  const kinds = [1, 2, 3].map(n => sugi({ seed: n, height: 22, bole: 0.06, wide: 4.6, rich: 1.5, colour: 0x33604c })), L = [];
  for (const [sx, d, top] of [[0.14, 150, 0.80], [0.03, 135, 0.62], [0.245, 165, 0.60], [0.31, 200, 0.40], [0.40, 175, 0.62], [0.49, 210, 0.34], [0.565, 220, 0.33], [0.44, 220, 0.36], [0.355, 215, 0.36], [0.20, 190, 0.52], [0.09, 185, 0.66], [0.62, 230, 0.30], [0.70, 200, 0.38], [0.76, 190, 0.46], [0.83, 170, 0.52], [-0.05, 160, 0.72], [0.53, 240, 0.30], [0.27, 230, 0.44], [0.92, 160, 0.56], [1.02, 150, 0.60], [0.66, 215, 0.36], [-0.14, 170, 0.7], [1.12, 160, 0.6], [0.80, 118, 0.56], [0.90, 124, 0.66], [1.0, 116, 0.60], [0.08, 230, 0.56], [0.17, 250, 0.44], [-0.02, 240, 0.60], [0.35, 260, 0.34], [0.46, 270, 0.33], [0.59, 270, 0.30], [0.74, 250, 0.42], [0.88, 230, 0.50], [-0.10, 130, 0.78], [0.205, 210, 0.46]]) L.push([sx, d, top * FV * d / 22]);
  L.forEach(([sx, d, s], i) => { put(kinds[i % 3].clone(), sx, d, base - 4, i * 1.9, s).name = 'cedar'; }); yield;
  const low = [1, 2].map(n => M.makeTree({ seed: n, height: 7.6, style: 'round', far: true, leaves: [0x24462e, 0x2c5034, 0x203e2c] })); for (let i = 0; i < 26; i++) { const sx = -0.12 + i * 0.05 + (r() - 0.5) * 0.03, d = 148 + r() * 34; if (sx > 0.42 && sx < 0.60) continue; put(low[i % 2].clone(), sx, d, base - 2, i, (0.10 + 0.06 * r()) * FV * d / 7.6).name = 'undergrowth'; }
  { const n = 60, V = [], I = [], C = []; for (let i = 0; i <= n; i++) { const sx = -0.4 + 1.8 * i / n, h = (0.10 + 0.20 * Math.exp(-(((sx - 0.76) / 0.16) ** 2)) + 0.06 * Math.exp(-(((sx - 0.5) / 0.1) ** 2)) + 0.012 * Math.sin(i * 2.3)) * FV * 420, [x, z] = at(sx, 420); V.push(x, -10, z, x, h, z); C.push(0.20, 0.36, 0.42, 0.22, 0.42, 0.44); if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const h = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); h.name = 'mountain'; S.add(h); }
  // the broad crowns that hang into the upper right corner; long grass and fern before the wall and at the left foot of the bank
  // (their stems stand outside the picture, or in the dark behind the wall)
  [[1.10, 56, 62, 0.4, 14, 2], [1.02, 92, 66, 2.1, 12, 5], [1.22, 92, 62, 4, 6, 3]].forEach(([sx, d, h, ry, y, seed]) => { put(leafy({ seed, height: h, colours: [0x2f5a40, 0x274c3a, 0x3a6a46, 0x47774c], bark: 0x5a4c44, sway: 0.02 }), sx, d, y, ry).name = 'broad tree'; });
  const fern = [1, 2].map(n => M.makeBush({ seed: n, leaf: 0x46663a })); for (let i = 0; i < 34; i++) { const right = i > 22, sx = right ? 0.80 + (i - 22) * 0.030 : -0.16 + i * 0.0165, d = right ? 50 - (i - 22) * 0.9 + 3 * r() : 90 + 10 * r(); put(fern[i % 2].clone(), sx, d, right ? -0.5 : 0, i * 2.1, (right ? 2.6 : 3.4) * (0.7 + 0.6 * r())).name = 'fern'; } yield;
  // the sun as it comes past the beam in the afternoon, and later the last light that falls slantwise through the wood
  { const add = (w, h, frag, sx, sy, d, rz = 0) => { const u = { a: { value: 0 } }, q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 v; void main() { v = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: `#include <clipping_planes_pars_fragment>\nvarying vec2 v; uniform float a; void main() {\n#include <clipping_planes_fragment>\n ${frag} }` })); const [x, z] = at(sx, d); q.position.set(x, sy, z); q.rotation.set(0, PI, rz); q.name = 'light'; q.renderOrder = 6; q.userData.free = 1; S.add(q); return u.a; };
    const sun = add(150, 150, 'float d = length(v), s = pow(max(0.0, 1.0 - d), 5.0) * 1.3 + 0.7 * smoothstep(0.045, 0.02, d) + 0.55 * pow(max(0.0, 1.0 - abs(v.x)), 3.0) * exp(-abs(v.y) * 110.0) + 0.25 * pow(max(0.0, 1.0 - abs(v.y) * 2.0), 3.0) * exp(-abs(v.x) * 120.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * s * a, 1.0);', 0.585, base + high * 1.02, 128);
    const slant = [[0.505, 0.44, 104, 22, 74], [0.30, 0.50, 140, 26, 92], [0.13, 0.52, 128, 18, 84]].map(([sx, y, d, w, h], i) => add(w, h, `float s = 0.0; for (int n = 0; n < 9; n++) { float k = float(n) + ${i * 9}.0, p = fract(sin(k * 12.99) * 437.58), q = fract(sin(k * 78.23) * 437.58), x = (v.x + 0.80 - 0.20 * float(n) + 0.16 * (p - 0.5)) / (0.05 + 0.16 * q * q);
      s += (0.25 + 0.75 * p) * exp(-x * x) * smoothstep(-1.0 + 0.7 * q, 0.1 + 0.5 * q, v.y) * (1.0 - smoothstep(-0.1 + 0.6 * p, 0.6 + 0.4 * p, v.y)); } s = (0.62 * s + 0.20 * smoothstep(-1.0, 0.1, v.y) * (1.0 - smoothstep(0.0, 1.0, v.y))) * pow(max(0.0, 1.0 - v.x * v.x), 1.5); gl_FragColor = vec4(vec3(1.0, 0.58, 0.30) * s * a, 1.0);`, sx, base + y * high * 0.9, d, -0.72));      // (a bundle of fine rays each, and every ray comes and goes at its own height)
    const hump = (v, a, b, c, d) => smooth((v - a) / (b - a)) * smooth((d - v) / (d - c)); W.each((b) => { const v = k(b); sun.value = hump(v, 0.10, 0.28, 0.42, 0.56); slant.forEach((q, i) => { q.value = 0.42 * hump(v, 0.36 + i * 0.03, 0.50, 0.62, 0.74); }); }); }
  S.traverse(m => { if (m.isMesh) { m.castShadow = false; } });
  W.add(S, o.x, o.z, { ry: a }); W.each((b) => { const p = focusAt(Math.max(from, Math.min(b, B1)), false, {}); S.position.x = o.x + (p.x - f0.x) * GOES; S.position.z = o.z + (p.z - f0.z) * GOES; });
  // ---- underfoot: large worn slabs, and beyond them the floor of the wood
  const p0 = focusAt((B0 + B1) / 2, false, {}), uK = { value: 0 }, e = [Math.sin(a), Math.cos(a)]; W.each((b) => { uK.value = k(b); });
  const PAVED = `{ vec2 d = p - 500.0 - vec2(${p0.x.toFixed(2)}, ${p0.z.toFixed(2)}); vec2 e = vec2(${e[0].toFixed(5)}, ${e[1].toFixed(5)}), q = vec2(dot(d, e), dot(d, vec2(-e.y, e.x))) + 0.25 * vec2(gN(p * 0.7), gN(p * 0.7 + 8.0)); float H = 5.2, row = floor(q.x / H), w = 6.5 + 4.0 * gH(vec2(row, 3.0)), y = q.y + 9.0 * gH(vec2(row, 7.0)), id = gH(vec2(row, floor(y / w)) + 0.5); vec2 f = vec2(fract(q.x / H) * H, fract(y / w) * w), m = min(f, vec2(H, w) - f); float j = min(m.x, m.y);
    vec3 st = c * mix(vec3(0.86, 0.84, 0.92), vec3(1.08, 1.05, 1.06), id) * (0.88 + 0.16 * gN(p * 1.3) + 0.08 * gN(p * 7.0) * fine); float moss = smoothstep(0.30, 0.06, j + 0.25 * gN(p * 2.0) - 0.05); st = mix(st, vec3(0.20, 0.27, 0.12) * (0.7 + 0.6 * gN(p * 6.0)), moss * 0.9);
    vec3 fl = mix(vec3(0.16, 0.22, 0.09), vec3(0.30, 0.24, 0.15), smoothstep(0.4, 0.6, gN(p * 0.4))) * (0.75 + 0.5 * gN(p * 3.0)); c = mix(st, fl, smoothstep(24.0, 28.0, abs(q.y) + 3.0 * gN(p * 0.3)));
    vec2 v = p * 0.16 + vec2(uK * 5.0, -uK * 3.0); float leaf = smoothstep(0.46, 0.60, gN(v) * 0.6 + gN(v * 2.7 + 3.0) * 0.4); c *= mix(vec3(0.60, 0.66, 0.84), vec3(1.06), leaf); rough = 0.85; }`;
  const fl = mesh(new THREE.PlaneGeometry(620, 620).rotateX(-PI / 2), groundMat('', {}), p0.x, -0.02, p0.z, false); fl.material = groundMat(PAVED, { colour: 0xb6b0b6, uniforms: { uK }, name: 'before the gate' }); { const m = fl.material, was = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { was(s, q); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;'); }; } fl.receiveShadow = true; fl.name = 'paving'; W.add(fl, p0.x, p0.z, { y: -0.02 });
  way(W, B0, B1, { kind: 'stone' });
  const air = motes(W, { colour: 0xfff0c8, seed: 3, size: 0.09, op: 0.6 }); for (const q of corners(B0, B1)) W.onTap(q.beat, () => { const p = q.ahead(3); air.burst(p.x, 0.5, p.z, 7); });
}
