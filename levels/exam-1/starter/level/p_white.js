// Between two times: a floor like still water, a sky with nothing in it but colour, and people who are only their outlines,
// all of them going somewhere. The red cord goes ahead through the air, and on the ground is the line the other one drew,
// some other day, crossing this one again and again. Twice a tall doorway stands in the way: who goes in red comes out
// blue. Bright: everything. One accent: the red.
import * as THREE from 'three';
import { tween, ease, held, mesh, Kit, craft, box, PAINT as FLAT } from 'models/core.js';
import { midline, corners, ring, rng, posAt, clamp, smooth, PI, TAU } from './land.js';
import { water, SKY } from './sky.js';
import { trail } from './trail.js';
import { motes } from './air.js';
import { ribbon } from './cord.js';
import { body } from './people.js';
import { reflects } from './mirror.js';
import { RED, BLUE } from './story.js';
import { diary } from './touches.js';

const B0 = 60, B1 = 72;
const LEFT = held({ value: 1 });                          // how much of the people is still there: before the great bowl opens, nobody
// an outline: dark at the head, gone into the light at the feet; aG: how far it has come apart
const OUTLINE = () => new THREE.ShaderMaterial({ transparent: true, clipping: true, uniforms: { t: SKY.t, hor: SKY.hor, left: LEFT }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aP; attribute float aG, aK, aS; uniform float t; varying float vY, vD, vG, vN; varying vec3 vC;
    void main() { vec3 p = position; float w = t * (1.0 + 0.4 * aP.z) * aP.x + aP.y * 20.0, sw = sin(w * 3.0) * min(1.0, aP.x) * aS, h = aS == 0.0 ? 0.0 : (abs(aS) > 0.9 ? 1.75 : 2.75); if (h > 0.0) { float a = sw * 0.42, y = p.y - h; p.z += -y * sin(a); p.y = h + y * cos(a); }
      p.z += aP.x > 0.0 ? mod(w * 1.3, 18.0) - 9.0 : 0.0; float r = fract(sin(dot(floor(position.xy * 5.0), vec2(12.98, 78.2))) * 437.5); p += aG * aG * vec3((r - 0.5) * 2.0, 1.0 + 3.0 * r, (fract(r * 7.0) - 0.5) * 2.0); vec4 q = instanceMatrix * vec4(p, 1.0);
      vY = position.y / 3.7; vG = aG; vC = aK > 3.5 ? vec3(0.9, 0.12, 0.10) : vec3(-1.0); vec4 mvPosition = viewMatrix * modelMatrix * q; vD = -mvPosition.z; vN = normalize((viewMatrix * vec4(mat3(instanceMatrix) * normal, 0.0)).xyz + 1e-4).z; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <common>
    #include <clipping_planes_pars_fragment>
    uniform vec3 hor; uniform float left; varying float vY, vD, vG, vN; varying vec3 vC; void main() {
    #include <clipping_planes_fragment>
    float far = smoothstep(22.0, 105.0, vD); vec3 c = mix(vec3(0.66, 0.50, 0.95), vec3(0.13, 0.10, 0.42), smoothstep(0.0, 0.9, vY)); c = mix(c, vec3(0.80, 0.74, 1.0), 0.5 * (1.0 - min(1.0, abs(vN)))); if (vC.r > 0.0) c = vC; c = mix(c, hor, far * 0.93); float a = smoothstep(0.0, 0.26, vY) * (1.0 - vG) * left; if (!(a > 0.02) || !(c.r + c.g + c.b > 0.01)) discard; gl_FragColor = vec4(c, min(a, 1.0)); }` });
// the doorway: two thin posts and a beam as high as three people, light along their inner edges, a film of colour between them
function doorway(from, to) {
  const g = new THREE.Group(), k = new Kit(2), w = 4.6, h = 8.6; for (const s of [-1, 1]) k.add(box(0.34, h, 0.5, 0.04), 0xffffff, FLAT, s * (w / 2 + 0.17), h / 2, 0); k.add(box(w + 0.68, 0.34, 0.5, 0.04), 0xffffff, FLAT, 0, h + 0.17, 0); k.add(box(w + 1.6, 0.1, 1.1, 0.03), 0xf2ecfa, FLAT, 0, 0.05, 0); const o = craft(k.geo(0)); o.name = 'doorway'; g.add(o);
  const u = held({ value: 0 }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, uniforms: { k: u, t: SKY.t, a: { value: new THREE.Color(from) }, b: { value: new THREE.Color(to) } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      varying vec2 v; void main() { v = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      uniform float k, t; uniform vec3 a, b; varying vec2 v; void main() {
      #include <clipping_planes_fragment>
      vec2 p = (v - vec2(0.5, 0.06)) * vec2(4.6, 8.6); float d = length(p), w = sin(d * 2.4 - t * 2.0) * 0.5 + 0.5, e = pow(abs(v.x - 0.5) * 2.0, 5.0) + pow(max(0.0, v.y - 0.6) * 2.5, 5.0); float front = smoothstep(k * 11.0 + 0.4, k * 11.0 - 0.4, d) * step(0.001, k), rim = exp(-pow((d - k * 11.0) / 0.5, 2.0)) * step(0.001, k) * (1.0 - k); vec3 c = mix(a, b, front);
      gl_FragColor = vec4(mix(c, vec3(1.0), 0.25 + rim * 0.6), clamp((0.20 + 0.12 * w + 0.5 * e) * (1.0 - 0.55 * k) + rim * 0.7, 0.0, 0.95)); }` });
  const f = mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m, 0, 0, 0, false); f.name = 'doorway'; g.add(f); g.name = 'doorway'; g.go = () => { tween(1.6, t => { u.value = ease.out(t); }); tween(0.7, t => { const e = t * t * (3 - 2 * t); g.scale.y = Math.max(0.001, 1 - e); g.visible = t < 1; }, 0.45); }; return g;
}
export function* white(W) {
  const r = rng(60), L = midline(B0, B1, { w: 4 }), c = posAt(66), seen = [];
  const floor = water(620, 620, { deep: 0xf6dcf6, clear: 0.55, ripple: 0.012, glint: 0.25, name: 'white floor', mirror: 0.62 }); W.add(floor, c.x, c.z);
  const sh = mesh(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), new THREE.ShadowMaterial({ color: 0x7a68c8, opacity: 0.22 }), 0, 0, 0, false); sh.name = 'shadows'; W.add(sh, c.x, c.z, { y: 0.012 }); yield;
  trail(W, 'white', { colour: 0xa58fe6, overgrown: 0.36, op: 0.6, wide: 0.6 });
  // ---- the doorways, where the line changes
  const gates = [[64, BLUE, RED], [68, RED, BLUE]].map(([b, x, y], i) => { const p = posAt(b), q = posAt(b + 0.05), d = doorway(...(i ? [BLUE, RED] : [RED, BLUE])); W.add(d, p.x, p.z, { ry: Math.abs(q.x - p.x) > Math.abs(q.z - p.z) ? PI / 2 : 0, solid: false }); W.at(b, () => { d.go(); air.burst(p.x, 2.4, p.z, 40); }); seen.push(d); return p; });
  // ---- the people: near and far, each on its own way
  const m = OUTLINE(), who = []; for (let i = 0; i < 300; i++) { const b = 54 + r() * 34, s = (r() < 0.5 ? -1 : 1) * (9 + Math.pow(r(), 0.75) * 46), q = L.bank(b, s), k = 0.92 + r() * 0.16, a = Math.floor(r() * 4) * PI / 2 + (r() - 0.5) * 0.3, walks = s * s > 170 ? 0.7 + r() * 0.5 : 0; if (W.gap(q.x, q.z) < 2.4 || gates.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 5) || !W.clear(q.x, q.z, { hw: 0.7, H: 3.8 * k })) continue; who.push([q.x, q.z, a, k, walks]); }
  const folk = []; for (let v = 0; v < 4; v++) { const S = who.filter((_, i) => i % 4 === v), n = S.length, g = body(v).clone(), im = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), A = new Float32Array(n * 4), G = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); G.setUsage(THREE.DynamicDrawUsage); S.forEach(([x, z, a, k, w], j) => { im.setMatrixAt(j, M.compose(new THREE.Vector3(x, 0, z), Q.setFromAxisAngle(up, a), new THREE.Vector3(k, k, k))); A.set([w, r(), r(), r()], j * 4); if (!w) folk.push({ x, z, j, ga: G }); }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aG', G); im.name = 'people'; im.castShadow = false; im.computeBoundingSphere(); im.boundingSphere.radius += 12; im.frustumCulled = false; W.add(im); seen.push(im); } yield;
  // ---- the cord: high along the right of the way, and at the far end over it and up into the light
  const pts = []; for (let i = 0; i <= 52; i++) { const b = B0 - 3 + i * 0.6, q = L.bank(b, 12.5 + 2.6 * Math.sin(b * 0.8) - 15 * Math.max(0, Math.min(1.6, (b - 71) / 5))); pts.push([q.x, 4.4 + 1.3 * Math.sin(b * 1.1) + 9 * Math.pow(Math.max(0, (b - 70) / 7), 2), q.z]); } const cord = ribbon(pts, { width: 0.24 }); W.add(cord, 0, 0); seen.push(cord); reflects(W, seen, B0, B1);
  // ---- the diary: the days in it go one after another
  const dq = L.bank(67.4, -8.2), days = diary(8); days.scale.setScalar(0.8); W.add(days, dq.x, dq.z, { ry: -PI * 0.75 + 0.3, y: 0, solid: true }); seen.push(days);
  // ---- the last breath before the bowl: they thin out, the diary goes under, and the cord runs off ahead into the sky
  W.each((b) => { LEFT.value = 1 - smooth((b - 68.6) / 2.6); days.position.y = -9.2 * smooth((b - 68.7) / 1.5); cord.userData.run.value = smooth((b - 70.2) / 1.9) * 0.62; });
  // ---- a tap: a ring on the floor, and whoever stands nearest comes apart into light
  const air = motes(W, { colour: 0xb9a4f0, seed: 6, size: 0.12, add: false, op: 0.8, drift: [0.1, 0.35, 0.1], up: 5 }), used = new Set();
  for (const q of corners(B0 + 0.4, B1)) { const lose = q.beat > 62.5; const near = folk.filter(f => !used.has(f)).map(f => [f, Math.hypot(f.x - q.x - 5, f.z - q.z - 5)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(a => a[0]), g = rippleOnWhite(W, q.x, q.z); near.forEach(f => used.add(f)); W.onTap(q.beat, () => { g.go(); if (lose) { days.userData.lose(); air.burst(dq.x, 4.5, dq.z, 16); } if (q.beat < 70.4) cord.userData.pluck(q.x + 5, q.z + 5); near.forEach((f, i) => { tween(1.2, t => { f.ga.array[f.j] = ease.out(t); f.ga.needsUpdate = true; }, i * 0.12); air.burst(f.x, 1.8, f.z, 26); }); }); }
}
// on white a ring of light cannot be seen: this one is a ring of the shade's colour
function rippleOnWhite(W, x, z) { const o = ring(W, x, z, { R: 9, colour: 0x9a86dc, power: 0.6, y: 0.03, secs: 1.6 }); o.material.blending = THREE.NormalBlending; return o; }
