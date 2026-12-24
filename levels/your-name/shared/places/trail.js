// What the other one left behind: a line that was drawn here long ago. Flat, worn, broken where the years took it. It can
// be run over; it is not there any more.
import * as THREE from 'three';
import { withFade } from '../engine/skies.js';

// pts: [{ beat, x, z }], from engine/two.js: way(a, b), mirrored(at, a, b), beside(by, a, b)
export function trail(W, pts, { colour = 0xd8604c, y = 0.05, op = 0.85, wide = 0.8, overgrown = 0.45 } = {}) {
  const P = [], I = [], T = []; let run = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], k = P.length / 3, h = wide / 2, x0 = Math.min(a.x, b.x) - h, x1 = Math.max(a.x, b.x) + h, z0 = Math.min(a.z, b.z) - h, z1 = Math.max(a.z, b.z) + h, l = Math.abs(b.x - a.x) + Math.abs(b.z - a.z); P.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1); T.push(a.beat, a.beat, b.beat, b.beat); I.push(k, k + 2, k + 1, k, k + 3, k + 2); run += l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
  const m = withFade(new THREE.MeshStandardMaterial({ color: colour, transparent: true, opacity: op, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), overgrown); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'old line'; o.renderOrder = 1; W.add(o, 0, 0, { y }); return o;
}
