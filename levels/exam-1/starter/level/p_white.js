// Between two times: nothing but white, and people who are only their outlines. The red cord goes ahead through the air, and
// on the ground is the line the other one drew, some other day, crossing this one again and again. Bright: everything.
// One accent: the red.
import * as THREE from 'three';
import { tween, ease, held, mesh, once, clamp, tileTex } from 'models/core.js';
import { groundMat } from '../engine/ground.js';
import { midline, corners, ring, rng, wave, posAt, PI, TAU, smooth, lerp } from './land.js';
import { water, withSky, SKY } from './sky.js';
import { trail } from './trail.js';
import { motes } from './air.js';
import { ribbon } from './cord.js';

const B0 = 60, B1 = 72;
// somebody, seen through mist: a head, a coat, a step
function walker(seed) {
  const r = rng(seed * 13), g = new THREE.BufferGeometry(), n = 16, prof = [[0.0, 0], [0.34, 0.02], [0.40, 0.7], [0.44, 1.5], [0.52, 2.2], [0.56, 2.62], [0.48, 2.86], [0.20, 3.0], [0.17, 3.12], [0.27, 3.26], [0.31, 3.5], [0.25, 3.74], [0.0, 3.84]], P = [], I = [];
  const kid = 1 - 0.16 * r(), wide = 0.85 + r() * 0.3, hair = r() < 0.5 ? 1.22 : 1; prof.forEach(([R, y], i) => { for (let j = 0; j < n; j++) { const a = j / n * TAU, h = i > 7 ? hair : wide, q = i < 3 && Math.abs(Math.sin(a)) > 0.8 ? 0.72 : 1; P.push(Math.cos(a) * R * h * q, y * kid, Math.sin(a) * R * h * 0.62 + (i > 7 ? 0.05 : 0)); } if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function* white(W) {
  const r = rng(60), L = midline(B0, B1, { w: 4 }), c = posAt(66);
  const floor = water(420, 420, { deep: 0xe0d6f4, clear: 0.5, ripple: 0.006, glint: 0, name: 'white floor' }); W.add(floor, c.x, c.z, { y: 0 });
  const sh = mesh(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), new THREE.ShadowMaterial({ color: 0x8a7ac0, opacity: 0.28 }), 0, 0, 0, false); sh.name = 'shadows'; W.add(sh, c.x, c.z, { y: 0.012 }); yield;
  trail(W, 'white', { colour: 0xe8402c, overgrown: 0.36, op: 0.92 });
  // ---- the people: some near, more behind them, fading into the white; each goes its own way, slowly
  const MAT = (near) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, clipping: true, uniforms: { t: SKY.t, hor: SKY.hor, gone: { value: null } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec3 aP; attribute float aG; uniform float t; varying float vY, vD, vG, vN; void main() { vec4 q = instanceMatrix * vec4(position, 1.0); float w = t * (0.5 + aP.z) + aP.x * 20.0; q.xz += aP.xy * 0.0; q.y += 0.05 * abs(sin(w * 2.0)); q.y += aG * aG * 1.2 * position.y; vY = position.y / 3.8; vG = aG; vec4 mvPosition = viewMatrix * modelMatrix * q; vD = -mvPosition.z; vN = normalize((viewMatrix * vec4(mat3(instanceMatrix) * normal, 0.0)).xyz).z; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      uniform vec3 hor; varying float vY, vD, vG, vN; void main() {
      #include <clipping_planes_fragment>
      float far = smoothstep(14.0, 62.0, vD); vec3 c = mix(vec3(0.44, 0.40, 0.72), vec3(0.72, 0.66, 0.92), vY * 0.7 + 0.3 * (1.0 - vN)); c = mix(c, hor, far * 0.92); float a = (0.62 + 0.3 * (1.0 - vN)) * smoothstep(-0.02, 0.16, vY) * (1.0 - vG); if (a < 0.02) discard; gl_FragColor = vec4(c, a); }` }); return m; };
  const m = MAT(), who = []; for (let i = 0; i < 260; i++) { const b = 56 + r() * 24, s = (r() < 0.5 ? -1 : 1) * (3.5 + Math.pow(r(), 0.8) * 34), q = L.bank(b, s), k = 0.95 + r() * 0.2; if (W.gap(q.x, q.z) < 2.2 || !W.clear(q.x, q.z, { hw: 0.6, H: 4 * k })) continue; who.push([q.x, q.z, r() * TAU, k]); }
  const kinds = [0, 1, 2, 3].map(walker), sets = kinds.map(() => []); who.forEach((w, i) => sets[i % 4].push(w)); const folk = [];
  kinds.forEach((g0, i) => { const g = g0.clone(), n = sets[i].length, im = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), A = new Float32Array(n * 3), G = new Float32Array(n); sets[i].forEach(([x, z, a, k], j) => { im.setMatrixAt(j, M.compose(new THREE.Vector3(x, 0, z), Q.setFromAxisAngle(up, a), new THREE.Vector3(k, k, k))); A.set([r(), r(), r()], j * 3); folk.push({ x, z, j, ga: null, st: held({ g: 0 }) }); }); const ga = new THREE.InstancedBufferAttribute(G, 1); ga.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aG', ga); folk.slice(-n).forEach(f => { f.ga = ga; }); im.name = 'people'; im.castShadow = false; im.frustumCulled = false; im.computeBoundingSphere(); W.add(im); }); yield;
  // ---- the cord: from beside the start of it to the far end, over the way and beside it
  const pts = []; for (let i = 0; i <= 30; i++) { const b = B0 - 1.5 + i * 0.5, q = L.bank(b, 7.5 * Math.sin(b * 0.95 + 0.6)); pts.push([q.x, 1.6 + 1.5 * Math.sin(b * 1.3) + 0.9 * Math.sin(b * 0.6), q.z]); } W.add(ribbon(pts, { width: 0.34 }), 0, 0);
  // ---- a tap: a ring on the floor, and whoever stands nearest comes apart into light
  const air = motes(W, { colour: 0xb9a4f0, seed: 6, size: 0.1, add: false, op: 0.7, drift: [0.1, 0.35, 0.1], up: 4 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 9, colour: 0xff6a52, power: 0.0, y: 0.03 }), near = folk.map(f => [f, Math.hypot(f.x - q.x - 3, f.z - q.z - 3)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(a => a[0]), g = rippleOnWhite(W, q.x, q.z); W.onTap(q.beat, () => { g.go(); near.forEach((f, i) => { tween(1.1, t => { f.ga.array[f.j] = ease.out(t); f.ga.needsUpdate = true; }, i * 0.12); }); near.forEach(f => air.burst(f.x, 1.4, f.z, 16)); }); }
}
// on white a ring of light cannot be seen: this one is a ring of the shade's colour
function rippleOnWhite(W, x, z) { const o = ring(W, x, z, { R: 9, colour: 0x9a86dc, power: 0.75, y: 0.03, secs: 1.6 }); o.material.blending = THREE.NormalBlending; return o; }
