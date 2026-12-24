// A long thing that follows the way without its corners: a deck, a kerb, a carriage. Its cross-section is a line of points
// [metres to the right, metres up], drawn out from beat b0 to beat b1. Seen from the side that lies left of the line of points.
import * as THREE from 'three';
import { mesh } from 'models/core.js';

export function band(W, L, b0, b1, section, mat, { step = 0.12, name = 'band', shadow = false, solid = false, from = null } = {}) {
  const P = [], N = [], I = [], n = Math.max(1, Math.round((b1 - b0) / step)), o = from || { x: 0, z: 0 };
  for (let s = 1; s < section.length; s++) { const [r0, y0] = section[s - 1], [r1, y1] = section[s], l = Math.hypot(r1 - r0, y1 - y0) || 1, up = (r1 - r0) / l, out = -(y1 - y0) / l;
    for (let i = 0; i <= n; i++) { const b = b0 + (b1 - b0) * i / n, m = L.mid(b), k = P.length / 3; for (const [r, y] of [[r0, y0], [r1, y1]]) { P.push(m.x - m.dz * r + o.x, y, m.z + m.dx * r + o.z); N.push(-m.dz * out, up, m.dx * out); } if (i < n) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const q = mesh(g, mat, 0, 0, 0, shadow); q.receiveShadow = true; q.name = name; return W.add(q, 0, 0, { solid });
}
// a bar with four sides, its middle at (r, y)
export const bar = (r, y, w, h) => [[r - w / 2, y + h / 2], [r + w / 2, y + h / 2], [r + w / 2, y - h / 2], [r - w / 2, y - h / 2], [r - w / 2, y + h / 2]];
