// The shared carriages (places/cars.js), seen from as low as this chapter sees them: the ribs over our heads and the beams between two cars
// would lie across the way, so they are taken out, and every other strap with them. Wraps trains() and gives back what it gives
import * as THREE from 'three';

const cut = (o, keep) => { const g = o.geometry, k = g.uuid, A = g.attributes.position, I = g.index, Q = []; if (cut.done.has(k)) { o.geometry = cut.done.get(k); return; } for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (keep((A.getX(t[0]) + A.getX(t[1]) + A.getX(t[2])) / 3, (A.getY(t[0]) + A.getY(t[1]) + A.getY(t[2])) / 3, i / I.count, A.getZ(t[0]))) Q.push(...t); }
  const q = g.clone(); q.setIndex(Q); cut.done.set(k, q); o.geometry = q; }; cut.done = new Map();
export function* carriage(W, build) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); const T = yield* build;
  W.scene.traverse(o => { if (was.has(o) || !o.isMesh) return;
    if (o.name === 'car fittings') cut(o, (x, y) => !(y > 3.5 && Math.abs(x) < 6.2 && !(Math.abs(Math.abs(x) - 5.72) < 0.1 && y < 3.5)));
    if (o.name === 'car straps') cut(o, (x, y, f, z) => Math.round((z + 100) / 0.66) % 2 === 0); });
  return T;
}
