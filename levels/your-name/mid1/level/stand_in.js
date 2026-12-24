// A stand-in for places/classroom.js while that is being made: the same measures, plain boxes.
import * as THREE from 'three';
import { K, ROOM, at, desk } from './plan.js';
export function* classroom(W) {
  const g = new THREE.Group(), M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), box = (w, h, d, x, y, z, m, cast = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  const wood = M(0xb98a5c), wall = M(0xe8e2d2), top = M(0xc99a66), iron = M(0x6a7078), green = M(0x2f5b4a);
  box(7.4, 0.1, 9.2, 0, -0.05, 0, wood, false); box(7.4, 0.18, 1.1, 0, 0.09, 4.05, wood); box(7.4, 3, 0.1, 0, 1.5, 4.65, wall); box(0.1, 3, 9.2, -3.75, 1.5, 0, wall); box(7.4, 0.1, 9.2, 0, 3.05, 0, wall); const board = box(4.2, 1.2, 0.05, 0, 1.55, 4.57, green);
  box(0.12, 0.85, 9.2, 3.76, 0.42, 0, wall); box(0.12, 0.5, 9.2, 3.76, 2.75, 0, wall); for (let i = 0; i < 6; i++) box(0.14, 1.7, i % 2 ? 0.08 : 0.5, 3.76, 1.65, -4.4 + i * 1.76, wall); for (let i = 0; i < 5; i++) box(0.06, 0.05, 1.7, 3.76, 1.9, -3.5 + i * 1.76, wall);
  for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) { const [x, z] = desk(c, r); box(0.6, 0.03, 0.42, x, 0.685, z, top); box(0.54, 0.12, 0.36, x, 0.6, z, iron); for (const [a, b] of [[-0.26, -0.17], [0.26, -0.17], [-0.26, 0.17], [0.26, 0.17]]) box(0.03, 0.67, 0.03, x + a, 0.335, z + b, iron); box(0.38, 0.03, 0.38, x, 0.405, z - 0.52, top); box(0.38, 0.2, 0.02, x, 0.72, z - 0.71, top); for (const [a, b] of [[-0.17, -0.7], [0.17, -0.7], [-0.17, -0.35], [0.17, -0.35]]) box(0.025, 0.4, 0.025, x + a, 0.2, z + b, iron); }
  g.scale.setScalar(K); W.add(g, ROOM.x, ROOM.z); yield; return { group: g, board, seat: (c, r) => { const [x, z] = desk(c, r), p = at(x, 0, z - 0.52); return { x: p[0], y: 0, z: p[2] }; } };
}
