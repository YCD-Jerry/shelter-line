// Nothing stands in a wall, or in another thing. The rooms and streets are laid out along the way by chance, and now and then a
// chest ends up half in the paper doors: once a place is built, each of the things that can be moved is pushed to the nearest
// spot where it touches nothing (what lies on it goes along), and where there is none, it goes.
//   tidy(W, { move: /chest|books/, from: /paper wall/, most: 2.4 })     answers what it did: [[name, 'moved' | 'gone', metres]]
// move: names of what may be moved, the first come first; from: what it must not touch, besides one another.
import * as THREE from 'three';

const IN = new THREE.Matrix4(), v = new THREE.Vector3(), SLACK = 0.06;       // (so much may still touch)
// the box round a thing, square to the thing itself: its corners on the ground, and from where to where it reaches up
function boxOf(at, meshes) {
  const e = at.elements, a = Math.atan2(-e[2], e[0]), c = Math.cos(a), s = Math.sin(a), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [g, m] of meshes) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b.isEmpty()) continue;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m); const q = [c * v.x - s * v.z, v.y, s * v.x + c * v.z]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } } }
  if (lo[0] > hi[0]) return null;
  const u = (lo[0] + hi[0]) / 2, w = (lo[2] + hi[2]) / 2;
  return { x: c * u + s * w, z: -s * u + c * w, c, s, hx: Math.max(0.01, (hi[0] - lo[0]) / 2 - SLACK), hz: Math.max(0.01, (hi[2] - lo[2]) / 2 - SLACK), y0: lo[1] + SLACK, y1: hi[1] - SLACK };
}
const solidIn = (o) => { const L = []; o.updateWorldMatrix(true, true); o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible && m.material.blending !== THREE.AdditiveBlending) L.push([m.geometry, m.matrixWorld]); }); return L; };
// do two of them meet? The four directions of their sides, one after another
function meet(A, B, dx = 0, dz = 0) {
  if (A.y1 < B.y0 || B.y1 < A.y0) return false;
  const x = B.x - A.x - dx, z = B.z - A.z - dz, r = A.c * B.c + A.s * B.s, q = A.s * B.c - A.c * B.s, R = Math.abs(r), Q = Math.abs(q);
  return Math.abs(A.c * x - A.s * z) < A.hx + B.hx * R + B.hz * Q && Math.abs(A.s * x + A.c * z) < A.hz + B.hx * Q + B.hz * R
    && Math.abs(B.c * x - B.s * z) < B.hx + A.hx * R + A.hz * Q && Math.abs(B.s * x + B.c * z) < B.hz + A.hx * Q + A.hz * R;
}
export function tidy(W, { move, from, most = 2.4 }) {
  const here = W.places.indexOf(W.cur), walls = [], things = [], did = [];
  for (const o of W.root.children) { if (o.userData.place !== here) continue;
    if (from.test(o.name)) { if (o.isInstancedMesh) { o.updateWorldMatrix(true, false); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, IN); const m = new THREE.Matrix4().multiplyMatrices(o.matrixWorld, IN), b = boxOf(m, [[o.geometry, m]]); if (b) walls.push(b); } } else { const b = boxOf(o.matrixWorld, solidIn(o)); if (b) walls.push(b); } }
    else if (!o.isInstancedMesh && move.test(o.name)) { const b = boxOf((o.updateWorldMatrix(true, false), o.matrixWorld), solidIn(o)); if (b) things.push({ o, b }); } }
  const size = (t) => t.b.hx * t.b.hz; things.sort((a, b) => size(b) - size(a));                       // (the big ones choose first)
  const free = (t, dx, dz, set) => !walls.some(w => meet(t.b, w, dx, dz)) && !set.some(q => meet(t.b, q.b, dx, dz));
  const clear = (b, dx, dz) => { for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) { const X = i * b.hx, Z = k * b.hz; if (W.solids.gap(b.x + dx + b.c * X + b.s * Z, b.z + dz - b.s * X + b.c * Z) < 0.05) return false; } return true; };
  const step = (t, dx, dz) => { t.o.position.x += dx; t.o.position.z += dz; t.b.x += dx; t.b.z += dz; t.o.updateWorldMatrix(true, true); for (const q of W.solids.bodies) if (q.o === t.o) { for (let i = 0; i < q.pts.length; i += 2) { q.pts[i] += dx; q.pts[i + 1] += dz; } } };
  const done = [];
  for (const t of things) { if (t.on) { done.push(t); continue; }
    if (free(t, 0, 0, done)) { done.push(t); continue; }
    const riders = things.filter(q => q !== t && !q.on && size(q) < size(t) && Math.abs(q.b.y0 - t.b.y1) < 0.3 && Math.hypot(q.b.x - t.b.x, q.b.z - t.b.z) < Math.max(t.b.hx, t.b.hz)); let best = null;
    for (let r = 0.15; r <= most && !best; r += 0.15) for (let a = 0; a < 24 && !best; a++) { const dx = Math.cos(a * 0.2618) * r, dz = Math.sin(a * 0.2618) * r; if (free(t, dx, dz, done) && clear(t.b, dx, dz)) best = [dx, dz, r]; }
    if (best) { step(t, best[0], best[1]); for (const q of riders) { step(q, best[0], best[1]); q.on = true; } done.push(t); did.push([t.o.name, 'moved', +best[2].toFixed(2)]); continue; }
    for (const q of [t, ...riders]) { q.on = true; W.root.remove(q.o); W.solids.bodies = W.solids.bodies.filter(s => s.o !== q.o); did.push([q.o.name, 'gone', 0]); }
  }
  return did;
}
