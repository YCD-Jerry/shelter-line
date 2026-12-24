// People, as many as a street needs in one draw: shoes, legs, a coat or a skirt, arms, a head with hair. They walk by
// themselves (the shader swings the legs and carries each along its own short way). Nobody has a face: the level is about
// one who cannot remember it.
import * as THREE from 'three';
import { once, rng } from 'models/core.js';
import { SKY } from '../engine/skies.js';
import { PI, TAU } from './land.js';

// aK: which part (0 coat, 1 legs, 2 skin, 3 hair, 4 bag); aS: how it swings (sign: which side; 0 not)
function body(kind) {
  return once('person' + kind, () => {
    const P = [], K = [], S = [], I = [], put = (rings, part, sw, n = 7, ox = 0, oz = 0) => { const b = P.length / 3; for (const [y, a, c, x = 0, z = 0] of rings) for (let j = 0; j < n; j++) { const t = j / n * TAU; P.push(ox + x + Math.cos(t) * a, y, oz + z + Math.sin(t) * c); K.push(part); S.push(sw); } for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const p = b + i * n + j, q = b + i * n + (j + 1) % n; I.push(p, p + n, q, q, p + n, q + n); } };
    const girl = kind % 2 === 1, hem = girl ? 1.35 : 1.62;
    for (const s of [-1, 1]) { put([[0, 0.02, 0.05, 0, 0.1], [0.02, 0.13, 0.27, 0, 0.1], [0.14, 0.12, 0.2, 0, 0.04], [0.22, 0.09, 0.1]], 3, s, 6, s * 0.2); put([[0.2, 0.1, 0.11], [0.95, 0.13, 0.15], [1.75, 0.18, 0.2]], girl ? 2 : 1, s, 6, s * 0.2); put([[1.55, 0.02, 0.02], [1.6, 0.075, 0.09], [1.72, 0.08, 0.09]], 2, -s * 0.8, 6, s * 0.58, 0.02); put([[1.68, 0.1, 0.11, s * 0.56], [2.2, 0.12, 0.13, s * 0.53], [2.7, 0.13, 0.15, s * 0.45], [2.82, 0.03, 0.03, s * 0.36]], 0, -s * 0.8, 6); }
    put(girl ? [[hem, 0.01, 0.01], [hem, 0.56, 0.42], [1.95, 0.33, 0.24], [2.4, 0.38, 0.25], [2.74, 0.42, 0.22], [2.86, 0.22, 0.15], [2.92, 0.1, 0.1]] : [[hem, 0.01, 0.01], [hem, 0.42, 0.3], [2.0, 0.38, 0.27], [2.5, 0.44, 0.27], [2.76, 0.47, 0.24], [2.88, 0.25, 0.16], [2.94, 0.11, 0.11]], 0, 0, 9);
    put([[2.86, 0.1, 0.1], [3.05, 0.1, 0.1], [3.1, 0.2, 0.22], [3.28, 0.255, 0.285], [3.46, 0.2, 0.22], [3.56, 0.02, 0.02]], 2, 0, 8); const back = -0.05;
    put(girl ? [[2.78, 0.05, 0.03, 0, -0.2], [2.8, 0.25, 0.12, 0, -0.16], [3.2, 0.285, 0.24, 0, -0.09], [3.42, 0.30, 0.31, 0, -0.02], [3.6, 0.21, 0.24, 0, back], [3.68, 0.01, 0.01, 0, back]] : [[3.12, 0.14, 0.05, 0, -0.2], [3.26, 0.275, 0.2, 0, -0.11], [3.44, 0.30, 0.31, 0, -0.02], [3.6, 0.22, 0.25, 0, back], [3.69, 0.01, 0.01, 0, back]], 3, 0, 8);
    if (kind > 1) put([[1.5, 0.01, 0.01, 0.64, 0.02], [1.5, 0.1, 0.3, 0.64, 0.02], [2.0, 0.09, 0.27, 0.62, 0.02], [2.02, 0.01, 0.01, 0.62, 0.02]], 4, 0, 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
  });
}
const HEAD = 'attribute float aK, aS; attribute vec4 aP; uniform float skT; varying float vK;\n', MOVE = `
  { vK = aK; float w = skT * (1.1 + 0.5 * aP.z) * aP.x + aP.y * 20.0, sw = sin(w * 3.1) * min(1.0, aP.x) * aS, h = aS == 0.0 ? 0.0 : (abs(aS) > 0.9 ? 1.75 : 2.75); float a = sw * 0.42; if (h > 0.0) { float y = transformed.y - h; transformed.z += -y * sin(a); transformed.y = h + y * cos(a); }
    transformed.y += 0.05 * abs(cos(w * 3.1)) * min(1.0, aP.x); if (aP.x > 0.0) { float L = 22.0, d = mod(w * 1.5, L), k = smoothstep(0.0, 1.0, d) * (1.0 - smoothstep(L - 1.0, L, d)); transformed.z += d - L * 0.5; transformed.xz *= vec2(1.0); transformed.y *= k; } }`;
const MAT = () => once('personmat', () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.skT = SKY.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <color_fragment>', 'vec3 coat = vec3(1.0);\n#ifdef USE_COLOR\ncoat = vColor;\n#endif\n#ifdef USE_INSTANCING_COLOR\ncoat = vColor;\n#endif\ndiffuseColor.rgb = vK < 0.5 ? coat : vK < 1.5 ? coat * 0.35 + vec3(0.05, 0.06, 0.10) : vK < 2.5 ? vec3(0.86, 0.62, 0.50) : vK < 3.5 ? vec3(0.055, 0.045, 0.06) : vec3(0.30, 0.14, 0.09);'); }; m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'people'; return m; });
const DEPTH = () => once('persondepth', () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { s.uniforms.skT = SKY.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE); }; m.customProgramCacheKey = () => 'peopledepth'; return m; });
const COATS = [0x3c4a6a, 0xe9e4da, 0x7d8a9e, 0xb9483c, 0x4f7b8c, 0xd9b88a, 0x2c3246, 0xf1eef0, 0x9a7f9c, 0x5e7a56];
// list: [x, z, turn, walks 0..1, scale]. Whoever walks goes up and down 22 units along its own direction; one whose walk would
// lead over the way stands still instead: people are walls, and a wall is never on the way
export function crowd(W, list, { seed = 1, coats = COATS, y = 0 } = {}) {
  const over = (x, z, t, s) => { if (W.gap) for (let d = -11; d <= 11; d += 1) if (W.gap(x + Math.sin(t) * d * s, z + Math.cos(t) * d * s) < 2.6) return true; return false; }; list = list.map(([x, z, t, w = 1, s = 1]) => [x, z, t, w > 0 && over(x, z, t, s) ? 0 : w, s]);
  const r = rng(seed * 71), out = [], c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 4; k++) { const L = list.filter((_, i) => i % 4 === k); if (!L.length) continue; const g = body(k).clone(), A = new Float32Array(L.length * 4), im = new THREE.InstancedMesh(g, MAT(), L.length); L.forEach(([x, z, t, w = 1, s = 1], i) => { im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(up, t), new THREE.Vector3(s, s, s))); im.setColorAt(i, c.set(coats[Math.floor(r() * coats.length)])); A.set([w, r(), r(), r()], i * 4); }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); im.customDepthMaterial = DEPTH(); im.name = 'people'; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere.radius += 14; W.add(im); out.push(im); }
  return out;
}
export { body };
