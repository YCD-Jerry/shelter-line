// The old gate among the cedars, and a whole day over it: the first thing one sees of the village. One looks up at it from the
// left below, and the picture stays as it is while noon, evening and deep night go by, a step with every tap.
//
// The line runs on all the while. So the gate, its wall, its lanterns and the wood are a stage of their own that goes along
// with the camera, all but an eighth of the way: they come a little nearer and no more. Only the stones underfoot pass by.
//   yield* gate(W, b0, b1, { k })        k(beat): how much of the day is gone, 0..1 (ticks.js)
import * as THREE from 'three';
import { Kit, craft, box, mesh, once, rng, smooth, PAINT as FLAT } from 'models/core.js';
import { makeTorii } from 'models/japan.js';
import { makeStoneLantern } from 'models/shrine.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { poseAt, focusAt } from 'engine/camera.js';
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
  const g = makeTorii({ seed: 1, width: 4.7, height: 4.75 }); g.position.set((R[0] + Q[0]) / 2, base, (R[1] + Q[1]) / 2); g.rotation.y = PI + turn; g.scale.set(m, high / 4.75, m * 1.25); S.add(g); yield;
  // ---- the steps up to it, and the rough wall on the right with the lantern on it
  { const st = new Kit(3), n = 9; for (let i = 0; i < n; i++) { const z = 70 + i * 3.4, x = at(0.5, z)[0]; st.add(box(74, 1.5, 3.8, 0.12), i % 2 ? 0xb4aebc : 0xa9a3b2, FLAT, x + 6, 0.2 + i * 0.74, z); } st.add(box(150, 1.4, 60, 0.1), 0x8d8a86, FLAT, 6, base - 0.8, 130); const s = craft(st.geo(0)); s.name = 'steps'; S.add(s);
    const w = new Kit(5), stone = () => once('gate stone' + Math.floor(r() * 5), () => { const q = new THREE.IcosahedronGeometry(1, 2), p = q.attributes.position, h = r() * 9; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), e = 1 - 0.16 * wave(v.x * 3 + h, v.z * 3 + v.y * 2, 1.3, h); p.setXYZ(i, Math.sign(v.x) * Math.abs(v.x) ** 0.62 * e, Math.sign(v.y) * Math.abs(v.y) ** 0.62 * e, Math.sign(v.z) * Math.abs(v.z) ** 0.7 * e); } q.computeVertexNormals(); return q; });
    const A = at(0.625, 74), B = at(1.12, 60), len = Math.hypot(B[0] - A[0], B[1] - A[1]), wa = Math.atan2(B[1] - A[1], B[0] - A[0]); for (let y = 0, j = 0; y < 5; y++, j++) for (let u = (j % 2) * 2; u < len;) { const q = 3.6 + r() * 2.6, h = 2.5; const cx = u + q / 2, x = A[0] + Math.cos(wa) * cx, z = A[1] + Math.sin(wa) * cx + y * 0.5; w.add(stone(), [0xa9a5a4, 0x9a9698, 0xb7b1aa, 0x8f8f92][Math.floor(r() * 4)], FLAT, x, 1.1 + y * 2.35 + r() * 0.3, z, { ry: -wa, rz: (r() - 0.5) * 0.2, sx: q * 0.52, sy: h * 0.54, sz: 1.9 }); u += q * 0.97; }
    const o = craft(w.geo(0)); o.name = 'rough wall'; S.add(o); const e = new THREE.Mesh(new THREE.PlaneGeometry(130, 60, 20, 10).rotateX(-PI / 2), swardMat('', false)); const col = new Float32Array(e.geometry.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) { col[i] = 0.16; col[i + 1] = 0.30; col[i + 2] = 0.09; } e.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = at(1.0, 96); e.position.set(p[0], 12.3, p[1]); e.name = 'bank'; S.add(e); } yield;
  const L1 = put(makeStoneLantern({ seed: 2 }), 0.725, 86, 11.6, 0.3, 10), L2 = put(makeStoneLantern({ seed: 5 }), 0.27, 128, base - 3.4, 0.2, 9.5);
  // (their light: only when it gets dark)
  { const F = []; for (const L of [L1, L2]) L.traverse(m => { if (m.isSprite) F.push([m.material = m.material.clone(), m.material.opacity, 'opacity']); else if (m.isMesh && m.material.emissiveIntensity > 0 && m.material.emissive.getHex()) { const q = m.material = m.material.clone(); F.push([q, q.emissiveIntensity, 'emissiveIntensity']); } }); W.each((b) => { const v = smooth((k(b) - 0.60) / 0.12); for (const [q, v0, n] of F) q[n] = v0 * (n === 'opacity' ? v : 0.06 + 0.94 * v); }); }
  // ---- the wood: tall cedars at the left out of the picture, one behind the gate, lower ones through it, a mountain far off
  const kinds = [1, 2, 3].map(n => sugi({ seed: n, height: 22, bole: 0.06, wide: 4.6, rich: 1.5, colour: 0x3f6a48 })), L = [];
  for (const [sx, d, top] of [[0.14, 150, 0.80], [0.03, 135, 0.62], [0.245, 165, 0.60], [0.31, 200, 0.40], [0.40, 175, 0.62], [0.49, 210, 0.34], [0.565, 220, 0.33], [0.44, 220, 0.36], [0.355, 215, 0.36], [0.20, 190, 0.52], [0.09, 185, 0.66], [0.62, 230, 0.30], [0.70, 200, 0.38], [0.76, 190, 0.46], [0.83, 170, 0.52], [-0.05, 160, 0.72], [0.53, 240, 0.30], [0.27, 230, 0.44], [0.92, 160, 0.56], [1.02, 150, 0.60], [0.66, 215, 0.36], [-0.14, 170, 0.7], [1.12, 160, 0.6]]) L.push([sx, d, top * FV * d / 22]);
  L.forEach(([sx, d, s], i) => { put(kinds[i % 3].clone(), sx, d, base - 4, i * 1.9, s).name = 'cedar'; }); yield;
  const low = [1, 2].map(n => M.makeTree({ seed: n, height: 7.6, style: 'round', far: true, leaves: [0x3f6b3a, 0x4a7840, 0x35603c] })); for (let i = 0; i < 26; i++) { const sx = -0.12 + i * 0.05 + (r() - 0.5) * 0.03, d = 148 + r() * 34; if (sx > 0.42 && sx < 0.60) continue; put(low[i % 2].clone(), sx, d, base - 3, i, (0.12 + 0.08 * r()) * FV * d / 7.6).name = 'undergrowth'; }
  { const n = 60, V = [], I = [], C = []; for (let i = 0; i <= n; i++) { const sx = -0.4 + 1.8 * i / n, h = (0.10 + 0.20 * Math.exp(-(((sx - 0.76) / 0.16) ** 2)) + 0.06 * Math.exp(-(((sx - 0.5) / 0.1) ** 2)) + 0.012 * Math.sin(i * 2.3)) * FV * 420, [x, z] = at(sx, 420); V.push(x, -10, z, x, h, z); C.push(0.20, 0.36, 0.42, 0.22, 0.42, 0.44); if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const h = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); h.name = 'mountain'; S.add(h); }
  // a great bough with broad leaves that hangs into the upper right corner
  put(M.makeTree({ seed: 7, height: 9, style: 'tall', leaves: [0x4c8a4a, 0x3f7a48, 0x5c9a50] }), 1.0, 66, 8, 2.2, 6.2).name = 'broad tree'; yield;
  S.traverse(m => { if (m.isMesh) { m.castShadow = false; } });
  W.add(S, o.x, o.z, { ry: a }); W.each((b) => { const p = focusAt(Math.max(from, Math.min(b, B1)), false, {}); S.position.x = o.x + (p.x - f0.x) * GOES; S.position.z = o.z + (p.z - f0.z) * GOES; });
  // ---- underfoot: large worn slabs, and beyond them the floor of the wood
  const p0 = focusAt((B0 + B1) / 2, false, {}), uK = { value: 0 }, e = [Math.sin(a), Math.cos(a)]; W.each((b) => { uK.value = k(b); });
  const PAVED = `{ vec2 d = p - 500.0 - vec2(${p0.x.toFixed(2)}, ${p0.z.toFixed(2)}); vec2 e = vec2(${e[0].toFixed(5)}, ${e[1].toFixed(5)}), q = vec2(dot(d, e), dot(d, vec2(-e.y, e.x))) + 0.25 * vec2(gN(p * 0.7), gN(p * 0.7 + 8.0)); float H = 5.2, row = floor(q.x / H), w = 6.5 + 4.0 * gH(vec2(row, 3.0)), y = q.y + 9.0 * gH(vec2(row, 7.0)), id = gH(vec2(row, floor(y / w)) + 0.5); vec2 f = vec2(fract(q.x / H) * H, fract(y / w) * w), m = min(f, vec2(H, w) - f); float j = min(m.x, m.y);
    vec3 st = c * mix(vec3(0.86, 0.84, 0.92), vec3(1.08, 1.05, 1.06), id) * (0.88 + 0.16 * gN(p * 1.3) + 0.08 * gN(p * 7.0) * fine); float moss = smoothstep(0.30, 0.06, j + 0.25 * gN(p * 2.0) - 0.05); st = mix(st, vec3(0.20, 0.27, 0.12) * (0.7 + 0.6 * gN(p * 6.0)), moss * 0.9);
    vec3 fl = mix(vec3(0.16, 0.22, 0.09), vec3(0.30, 0.24, 0.15), smoothstep(0.4, 0.6, gN(p * 0.4))) * (0.75 + 0.5 * gN(p * 3.0)); c = mix(st, fl, smoothstep(19.0, 22.0, abs(q.y) + 3.0 * gN(p * 0.3)));
    vec2 v = p * 0.16 + vec2(uK * 5.0, -uK * 3.0); float leaf = smoothstep(0.46, 0.60, gN(v) * 0.6 + gN(v * 2.7 + 3.0) * 0.4); c *= mix(vec3(0.60, 0.66, 0.84), vec3(1.06), leaf); rough = 0.85; }`;
  const fl = mesh(new THREE.PlaneGeometry(620, 620).rotateX(-PI / 2), groundMat('', {}), p0.x, -0.02, p0.z, false); fl.material = groundMat(PAVED, { colour: 0xb3adb8, uniforms: { uK }, name: 'before the gate' }); { const m = fl.material, was = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { was(s, q); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;'); }; } fl.receiveShadow = true; fl.name = 'paving'; W.add(fl, p0.x, p0.z, { y: -0.02 });
  way(W, B0, B1, { kind: 'stone' });
  const air = motes(W, { colour: 0xfff0c8, seed: 3, size: 0.09, op: 0.6 }); for (const q of corners(B0, B1)) W.onTap(q.beat, () => { const p = q.ahead(3); air.burst(p.x, 0.5, p.z, 7); });
}
