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

// the red has stood in the rain for a hundred years: it comes off in strips along the grain, and the wood under it has gone grey
function aged(g, W, H) {
  g.traverse(m => { if (!m.isMesh) return; const red = m.material.color.r > 0.5 && m.material.metalness < 0.5, q = m.material = m.material.clone(), was = q.onBeforeCompile; if (!red && m.material.metalness < 0.5) { q.color.setHex(0x3c3b40); q.roughness = 0.9; }
    if (red) q.color.setHex(0xc4432a), q.roughness = 0.8; q.userData = { ...q.userData, aged: 1 }; q.customProgramCacheKey = () => 'aged gate' + red;
    q.onBeforeCompile = (s, n) => { was?.call(q, s, n); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOld = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOld; float oH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float oN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(oH(i), oH(i + vec3(1, 0, 0)), f.x), mix(oH(i + vec3(0, 1, 0)), oH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(oH(i + vec3(0, 0, 1)), oH(i + vec3(1, 0, 1)), f.x), mix(oH(i + vec3(0, 1, 1)), oH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ bool post = abs(abs(vOld.x) - ${(W / 2).toFixed(2)}) < 0.42 && vOld.y < ${(H - 1.05).toFixed(2)}; vec3 a = post ? vec3(26.0, 1.7, 26.0) : vec3(1.7, 24.0, 24.0), b = post ? vec3(8.0, 0.9, 8.0) : vec3(0.9, 8.0, 8.0);
  float grain = oN(vOld * a * 1.6), big = oN(vOld * b), foot = post ? smoothstep(1.7, 0.0, vOld.y) : 0.0, off = smoothstep(0.62, 0.68, big * 0.62 + oN(vOld * a) * 0.38 + 0.16 * foot + 0.05 * oN(vOld * 1.3));
  diffuseColor.rgb *= 0.80 + 0.30 * grain; ${red ? 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.50, 0.46), smoothstep(0.40, 0.62, oN(vOld * b * 0.6 + 9.0)) * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.37, 0.33) * (0.7 + 0.5 * grain), off * 0.9); diffuseColor.rgb *= mix(1.0, 0.55, smoothstep(0.55, 0.0, vOld.y));' : ''} }`); }; });
  // the board in the middle: gold letters on black, in a frame
  const c = document.createElement('canvas'); c.width = 128; c.height = 176; const x = c.getContext('2d'); x.fillStyle = '#3a2f28'; x.fillRect(0, 0, 128, 176); x.strokeStyle = '#8a7446'; x.lineWidth = 7; x.strokeRect(8, 8, 112, 160); x.fillStyle = '#d8b25a'; x.font = '700 47px "Noto Serif CJK JP","Yu Mincho",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [['宮水', 88], ['神社', 40]].forEach(([w, u]) => [...w].forEach((ch, i) => x.fillText(ch, u, 56 + i * 62)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const b = mesh(box(0.62, 0.85, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.8 }), 0, H - 0.52, 0.2), f = mesh(new THREE.PlaneGeometry(0.54, 0.77), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, H - 0.52, 0.236); b.rotation.x = f.rotation.x = 0.14; g.add(b, f); return g;
}

const GOES = 0.88, FV = 1.109, FH = 1.97;                                 // how much of the way the stage goes along; the picture's height and width a metre before the lens
export function* gate(W, B0, B1, { k = () => 0, from = 0, mid = 7.5 } = {}) {
  const r = rng(4), c = poseAt(focusAt(mid, false), 0, mid, false), a = Math.atan2(c.t[0] - c.p[0], c.t[2] - c.p[2]), S = new THREE.Group(), f0 = focusAt(mid, false, {}), o = { x: c.p[0], z: c.p[2] }; S.name = 'the gate and its wood';
  // on the stage: z into the picture, x to the LEFT. at(sx, d): d metres from the lens, sx across the picture (0 left, 1 right)
  const at = (sx, d) => [-(sx - 0.5) * FH * d, d], put = (m, sx, d, y = 0, ry = 0, s = 1) => { const [x, z] = at(sx, d); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); S.add(m); return m; };
  // ---- the gate: the right post nearer than the left one, so that its beams climb to the right
  const R = at(0.635, 84), Q = at(0.375, 126), wide = Math.hypot(R[0] - Q[0], R[1] - Q[1]), turn = Math.atan2(R[1] - Q[1], -(R[0] - Q[0])), high = wide * 0.90, base = 6.4, m = wide / 4.7;
  const g = aged(makeTorii({ seed: 1, width: 4.7, height: 4.75 }), 4.7, 4.75); g.position.set((R[0] + Q[0]) / 2, base, (R[1] + Q[1]) / 2); g.rotation.y = PI + turn; g.scale.set(m, high / 4.75, m * 1.5); S.add(g); yield;
  // ---- the steps up to it, and the rough wall on the right with the lantern on it
  { const st = new Kit(3), n = 9; for (let i = 0; i < n; i++) { const z = 70 + i * 3.4, x = at(0.5, z)[0]; st.add(box(74, 1.5, 3.8, 0.12), i % 2 ? 0xb4aebc : 0xa9a3b2, FLAT, x + 6, 0.2 + i * 0.74, z); } const s = craft(st.geo(0)); s.name = 'steps'; S.add(s);
    const w = new Kit(5), stone = () => once('gate stone' + Math.floor(r() * 5), () => { const q = new THREE.IcosahedronGeometry(1, 2), p = q.attributes.position, h = r() * 9; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), e = 1 - 0.16 * wave(v.x * 3 + h, v.z * 3 + v.y * 2, 1.3, h); p.setXYZ(i, Math.sign(v.x) * Math.abs(v.x) ** 0.62 * e, Math.sign(v.y) * Math.abs(v.y) ** 0.62 * e, Math.sign(v.z) * Math.abs(v.z) ** 0.7 * e); } q.computeVertexNormals(); return q; });
    const A = at(0.625, 74), B = at(1.12, 60), len = Math.hypot(B[0] - A[0], B[1] - A[1]), wa = Math.atan2(B[1] - A[1], B[0] - A[0]); for (let y = 0, j = 0; y < 5; y++, j++) for (let u = (j % 2) * 2; u < len;) { const q = 3.6 + r() * 2.6, h = 2.5; const cx = u + q / 2, x = A[0] + Math.cos(wa) * cx, z = A[1] + Math.sin(wa) * cx + y * 0.5; w.add(stone(), [0xa9a5a4, 0x9a9698, 0xb7b1aa, 0x8f8f92][Math.floor(r() * 4)], FLAT, x, 1.1 + y * 2.35 + r() * 0.3, z, { ry: -wa, rz: (r() - 0.5) * 0.2, sx: q * 0.52, sy: h * 0.54, sz: 1.9 }); u += q * 0.97; }
    const o = craft(w.geo(0)); o.name = 'rough wall'; S.add(o); }
  // the ground it all stands on: a bank of grass and fern that rises from the paving, higher at the right behind the wall
  { const e = new THREE.PlaneGeometry(700, 230, 90, 40).rotateX(-PI / 2).translate(0, 0, 200), p = e.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), sx = 0.5 - x / (FH * z), right = smooth((sx - 0.63) / 0.05), side = smooth((0.20 - sx) / 0.06); p.setY(i, -0.6 + (base + 0.4 + 2.2 * side) * smooth((z - (side ? 92 : 97)) / 14) + 6.4 * right * smooth((z - 74 + 40 * Math.max(0, 1 - right)) / 6) + 0.5 * Math.sin(x * 0.21) * Math.sin(z * 0.17)); const v = 0.75 + 0.5 * wave(x, z, 0.12, 3); C[i * 3] = 0.12 * v; C[i * 3 + 1] = 0.22 * v; C[i * 3 + 2] = 0.075 * v; }
    e.setAttribute('color', new THREE.BufferAttribute(C, 3)); e.computeVertexNormals(); const q = new THREE.Mesh(e, swardMat('', false)); q.name = 'bank'; S.add(q); } yield;
  const L1 = put(makeStoneLantern({ seed: 2 }), 0.725, 86, 11.6, 0.3, 10), L2 = put(makeStoneLantern({ seed: 5 }), 0.27, 128, base - 3.4, 0.2, 9.5);
  // (their light: only when it gets dark)
  { const F = []; for (const L of [L1, L2]) L.traverse(m => { if (m.isSprite) F.push([m.material = m.material.clone(), m.material.opacity, 'opacity']); else if (m.isMesh && m.material.emissiveIntensity > 0 && m.material.emissive.getHex()) { const q = m.material = m.material.clone(); F.push([q, q.emissiveIntensity, 'emissiveIntensity']); } }); W.each((b) => { const v = smooth((k(b) - 0.60) / 0.12); for (const [q, v0, n] of F) q[n] = v0 * (n === 'opacity' ? v : 0.06 + 0.94 * v); }); }
  // ---- the wood: tall cedars at the left out of the picture, one behind the gate, lower ones through it, a mountain far off
  const kinds = [1, 2, 3].map(n => sugi({ seed: n, height: 22, bole: 0.06, wide: 4.6, rich: 1.5, colour: 0x33604c })), L = [];
  for (const [sx, d, top] of [[0.14, 150, 0.80], [0.03, 135, 0.62], [0.245, 165, 0.60], [0.31, 200, 0.40], [0.40, 175, 0.62], [0.49, 210, 0.34], [0.565, 220, 0.33], [0.44, 220, 0.36], [0.355, 215, 0.36], [0.20, 190, 0.52], [0.09, 185, 0.66], [0.62, 230, 0.30], [0.70, 200, 0.38], [0.76, 190, 0.46], [0.83, 170, 0.52], [-0.05, 160, 0.72], [0.53, 240, 0.30], [0.27, 230, 0.44], [0.92, 160, 0.56], [1.02, 150, 0.60], [0.66, 215, 0.36], [-0.14, 170, 0.7], [1.12, 160, 0.6], [0.08, 230, 0.56], [0.17, 250, 0.44], [-0.02, 240, 0.60], [0.35, 260, 0.34], [0.46, 270, 0.33], [0.59, 270, 0.30], [0.74, 250, 0.42], [0.88, 230, 0.50], [-0.10, 130, 0.78], [0.205, 210, 0.46]]) L.push([sx, d, top * FV * d / 22]);
  L.forEach(([sx, d, s], i) => { put(kinds[i % 3].clone(), sx, d, base - 4, i * 1.9, s).name = 'cedar'; }); yield;
  const low = [1, 2].map(n => M.makeTree({ seed: n, height: 7.6, style: 'round', far: true, leaves: [0x3f6b3a, 0x4a7840, 0x35603c] })); for (let i = 0; i < 26; i++) { const sx = -0.12 + i * 0.05 + (r() - 0.5) * 0.03, d = 148 + r() * 34; if (sx > 0.42 && sx < 0.60) continue; put(low[i % 2].clone(), sx, d, base - 2, i, (0.10 + 0.06 * r()) * FV * d / 7.6).name = 'undergrowth'; }
  { const n = 60, V = [], I = [], C = []; for (let i = 0; i <= n; i++) { const sx = -0.4 + 1.8 * i / n, h = (0.10 + 0.20 * Math.exp(-(((sx - 0.76) / 0.16) ** 2)) + 0.06 * Math.exp(-(((sx - 0.5) / 0.1) ** 2)) + 0.012 * Math.sin(i * 2.3)) * FV * 420, [x, z] = at(sx, 420); V.push(x, -10, z, x, h, z); C.push(0.20, 0.36, 0.42, 0.22, 0.42, 0.44); if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const h = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); h.name = 'mountain'; S.add(h); }
  // a great bough with broad leaves that hangs into the upper right corner
  put(M.makeTree({ seed: 7, height: 9, style: 'tall', leaves: [0x4c8a4a, 0x3f7a48, 0x5c9a50] }), 1.0, 66, 8, 2.2, 6.2).name = 'broad tree'; yield;
  // the sun as it comes past the beam in the afternoon, and later the last light that falls slantwise through the wood
  { const add = (w, h, frag, sx, sy, d, rz = 0) => { const u = { a: { value: 0 } }, q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 v; void main() { v = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: `#include <clipping_planes_pars_fragment>\nvarying vec2 v; uniform float a; void main() {\n#include <clipping_planes_fragment>\n ${frag} }` })); const [x, z] = at(sx, d); q.position.set(x, sy, z); q.rotation.set(0, PI, rz); q.name = 'light'; q.renderOrder = 6; q.userData.free = 1; S.add(q); return u.a; };
    const sun = add(150, 150, 'float d = length(v), s = pow(max(0.0, 1.0 - d), 5.0) * 1.3 + 0.7 * smoothstep(0.045, 0.02, d) + 0.55 * pow(max(0.0, 1.0 - abs(v.x)), 3.0) * exp(-abs(v.y) * 110.0) + 0.25 * pow(max(0.0, 1.0 - abs(v.y) * 2.0), 3.0) * exp(-abs(v.x) * 120.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * s * a, 1.0);', 0.585, base + high * 1.02, 128);
    const slant = [[0.505, 0.40, 104, 9, 46], [0.80, 0.62, 118, 6, 50], [0.30, 0.52, 140, 10, 70], [0.145, 0.50, 128, 6, 60]].map(([sx, y, d, w, h], i) => add(w, h, `float s = pow(max(0.0, 1.0 - abs(v.x)), 1.6) * smoothstep(-1.0, -0.1, v.y) * smoothstep(1.0, 0.5, v.y); gl_FragColor = vec4(vec3(1.0, 0.46, 0.14) * s * a, 1.0);`, sx, base + y * high * 0.9, d, 0.72));
    const hump = (v, a, b, c, d) => smooth((v - a) / (b - a)) * smooth((d - v) / (d - c)); W.each((b) => { const v = k(b); sun.value = hump(v, 0.10, 0.28, 0.42, 0.56); slant.forEach((q, i) => { q.value = 0.42 * hump(v, 0.36 + i * 0.03, 0.50, 0.62, 0.74); }); }); }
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
