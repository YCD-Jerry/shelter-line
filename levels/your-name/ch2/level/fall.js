// He has drunk what she left, and falls: no ground, no sky, everything rushes up past the line. Her cord comes unwound beside
// it and shows where it goes; pictures out of her life rise on both sides, in chalk, each for a moment. No taps in here.
import * as THREE from 'three';
import { mesh, held } from 'models/core.js';
import { way } from 'places/way.js';
import { ribbon } from 'places/cord.js';
import { memory } from 'places/pastel.js';
import { posAt, rng, smooth, PI } from 'places/land.js';

const HERS = ['cord', 'torii', 'lake', 'hands', 'comet', 'train'];
const CLIP_V = '#include <common>\n#include <clipping_planes_pars_vertex>\n', CLIP_F = '#include <common>\n#include <clipping_planes_pars_fragment>\n';

// streaks of light, a box of them round the camera, all going up
function streaks(W, n, from, to) {
  const r = rng(47), P = [], A = []; for (let i = 0; i < n; i++) { const q = [r() * 70, r() * 46, r() * 70], v = 0.6 + r() * 0.9, h = r(); for (const e of [0, 1]) { P.push(...q); A.push(e, v, h); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(A, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { t: { value: 0 }, op: { value: 0 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: CLIP_V + `attribute vec3 aE; uniform float t; varying float vA; varying float vH; void main() { vec3 c = cameraPosition + vec3(24.0, 0.0, 8.0), p = position; p.xz = c.xz + mod(p.xz - c.xz, 70.0) - 35.0; p.y = mod(position.y + t * 30.0 * aE.y, 46.0) - 26.0 + aE.x * (2.6 + 3.4 * aE.y);
      vA = aE.x * smoothstep(5.0, 14.0, distance(p, cameraPosition)) * smoothstep(-26.0, -14.0, p.y) * (1.0 - smoothstep(12.0, 20.0, p.y)); vH = aE.z; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}`,
    fragmentShader: CLIP_F + `uniform float op; varying float vA, vH; void main() {\n#include <clipping_planes_fragment>\n gl_FragColor = vec4(mix(vec3(0.45, 0.62, 1.0), vec3(1.0, 0.72, 0.62), step(0.72, vH)), vA * op); }` });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.name = 'streaks'; o.renderOrder = 5; W.add(o, 0, 0);
  W.each((b, dt, t) => { u.t.value = t; u.op.value = 0.85 * smooth((b - from) / 0.8) * (1 - smooth((b - to) / 0.8)); o.visible = u.op.value > 0.01; });
}

export function* fall(W, b0, b1) {
  const at = (b, right, y = 0) => { const p = posAt(b); return [p.x, y, p.z + right]; };                   // (the line goes along +x here, from its last corner to the end)
  way(W, b0 - 1.2, b1 + 1.2, { kind: 'light', half: 1.3 }); streaks(W, W.low ? 260 : 620, b0 - 0.8, b1 + 0.4); yield;
  // the cord: up out of the depth behind, round the line in wide turns, on into what comes next
  { const pts = []; for (let b = b0 - 1; b <= b1 + 2.5; b += 0.12) { const a = (b - b0) * 2.3, R = 4.6 - 1.1 * smooth((b - b1 + 1) / 3); pts.push(at(b, R * Math.cos(a), 1.6 + R * 0.62 * Math.sin(a) - 14 * smooth((b0 + 0.4 - b) / 1.4))); }
    const c = ribbon(pts, { width: 0.2, sway: 0.2, name: 'the cord in the fall' }); c.userData.hangs = 'in the air'; W.add(c, 0, 0); } yield;
  const pics = [], PL = new THREE.PlaneGeometry(1, 1); for (let i = 0; i < 6; i++) {
    const u = { map: { value: memory(HERS[i]) }, a: held({ value: 0 }) }, s = i % 2 ? 1 : -1, b = b0 + 1.1 + i * 0.72, o = new THREE.Mesh(PL, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, uniforms: u, vertexShader: CLIP_V + 'varying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: CLIP_F + 'varying vec2 vU; uniform sampler2D map; uniform float a; void main() {\n#include <clipping_planes_fragment>\n vec4 c = texture2D(map, vU); gl_FragColor = vec4(c.rgb * 1.2, c.a * a); }' }));
    o.scale.set(10.4, 7.8, 1); o.name = 'memory'; o.renderOrder = 2; o.userData.hangs = 'in the air'; const p = at(b + 2.2, s * (8.4 + (i % 3))); W.add(o, p[0], p[2], { ry: -PI * 0.64 - s * 0.3 }); pics.push({ o, b, u }); }
  W.each((b) => { for (const p of pics) { const t = (b - p.b) / 2.1; p.u.a.value = smooth((t + 0.35) / 0.4) * (1 - smooth((t - 0.75) / 0.35)); p.o.visible = p.u.a.value > 0.004; p.o.position.y = 1.5 + 8 * t * Math.abs(t) + 2.5 * t; } }); yield;
}
