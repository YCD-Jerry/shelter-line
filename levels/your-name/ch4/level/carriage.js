// The shared carriages (places/cars.js), cut open for this chapter's camera, which flies as low as their windows. The ribs over our heads
// and the beams between two cars go, and every other strap with them. On our own train the whole left side goes too, down to the sills:
// the camera looks in from there, across the car, at the windows on the right and at the other train behind them
import * as THREE from 'three';

const M = new THREE.Matrix4(), done = new Map(), SILL = 1.44;
const cut = (o, key, keep) => { const g = o.geometry, k = g.uuid + key; if (!done.has(k)) { const A = g.attributes.position, I = g.index || { count: A.count, getX: (i) => i }, Q = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], m = (f) => (f.call(A, t[0]) + f.call(A, t[1]) + f.call(A, t[2])) / 3; if (keep(m(A.getX), m(A.getY), m(A.getZ), t.map(j => A.getY(j)))) Q.push(...t); } const q = g.clone(); q.setIndex(Q); done.set(k, q); } o.geometry = done.get(k); };
// solo: there is no second train
// the same shape with everything over the sill pressed down onto it, on the sides asked for: a clean edge where the wall ends
const press = (o, key, side) => { const g = o.geometry, k = g.uuid + key; if (!done.has(k)) { const n = g.clone(), A = n.attributes.position; for (let i = 0; i < A.count; i++) if (side(A.getX(i)) && A.getY(i) > SILL) A.setY(i, SILL); n.computeBoundingSphere(); done.set(k, n); } o.geometry = done.get(k); };
// look: [from, to]: between these beats our right wall sinks out of the way too, and one looks straight at the other train
export function* carriage(W, build, { solo = false, look = null } = {}) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); const T = yield* build, all = []; W.scene.traverse(o => { if (!was.has(o) && o.isMesh) all.push(o); });
  // where the cars stand, ours first: (car, metres along it, metres to its right) -> a place
  const cars = []; for (const o of all) if (o.name === 'car wall') for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); cars.push({ x: M.elements[12], z: M.elements[14], ry: Math.atan2(M.elements[8], M.elements[10]) }); } T.cars = cars; const mineN = solo ? cars.length : cars.length / 2; { const w = all.find((o) => o.name === 'car wall'); w.geometry.computeBoundingBox(); T.long = w.geometry.boundingBox.max.z * 2; }
  T.inside = (i, along, right) => { const c = cars[i], s = Math.sin(c.ry), k = Math.cos(c.ry); return { x: c.x + s * along - k * right, z: c.z + k * along + s * right, ry: c.ry }; };
  const ours = new Set(), first = (o) => { let mine = false; o.getMatrixAt(0, M); for (let i = 0; i < mineN; i++) if (Math.hypot(cars[i].x - M.elements[12], cars[i].z - M.elements[14]) < 0.1) mine = true; return mine; };
  // a bench stands somewhere in its car: is it one of ours, and which side is it on? Those on the left are lower, to look over
  const bench = (o) => { let mine = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const x = M.elements[12], z = M.elements[14]; for (let k = 0; k < mineN; k++) { const c = cars[k], s = Math.sin(c.ry), q = Math.cos(c.ry), along = (x - c.x) * s + (z - c.z) * q, right = -(x - c.x) * q + (z - c.z) * s; if (Math.abs(along) > 13 || Math.abs(right) > 1) continue; mine = true; if (M.elements[8] * s + M.elements[10] * q > 0) { M.elements[5] *= 0.62; o.setMatrixAt(i, M); } } } return mine; };
  for (const o of all) { if (o.isInstancedMesh && /^car |straps/.test(o.name) && (o.name === 'car bench' ? bench(o) : first(o))) ours.add(o); }
  const low = (ys) => Math.max(...ys) < SILL + 0.1;
  for (const o of all) { const me = ours.has(o), side = me ? ' open' : '';
    if (o.name === 'car fittings') cut(o, side, (x, y, z, ys) => !(y > 3.5 && Math.abs(x) < 6.2) && !(me && x > 4.4 && !low(ys)));
    else if (o.name === 'straps') cut(o, side, (x, y, z) => Math.round((z + 100) / 0.66) % 2 === 0 && !(me && x > 0));
    else if (o.name === 'car bench') cut(o, '', (x, y) => y < 2.15);
    else if (me && /wall|glass|notice|lamps/.test(o.name)) {
      if (look) { const up = o.clone(); up.geometry = o.geometry; cut(up, ' upper right', (x, y, z, ys) => x < 0 && !low(ys)); up.name = o.name; up.renderOrder = o.renderOrder; up.castShadow = false; W.add(up); const [a, b] = look, y0 = up.position.y; W.each((t) => { const k = Math.min(1, Math.max(0, (t - a) / 1.6)) * (1 - Math.min(1, Math.max(0, (t - b) / 1.6))), e = k * k * (3 - 2 * k); up.position.y = y0 - 3.4 * e; up.visible = e < 0.99; }); }
      press(o, look ? ' both' : ' left', look ? () => true : (x) => x > 0); }
    else if (o.name === 'bellows') { const A = o.geometry.attributes.position, x0 = A.getX(0), z0 = A.getZ(0); if (!cars.slice(0, mineN).some(c => Math.hypot(c.x - x0, c.z - z0) < 17)) continue; const c = cars.slice(0, mineN).reduce((a, b) => Math.hypot(a.x - x0, a.z - z0) < Math.hypot(b.x - x0, b.z - z0) ? a : b); const s = Math.sin(c.ry), k = Math.cos(c.ry); cut(o, side, (x, y, z, ys) => Math.max(...ys) < 3.92 && (-(x - c.x) * k + (z - c.z) * s > -4 || low(ys))); } }
  return T;
}
