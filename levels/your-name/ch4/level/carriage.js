// The shared carriages (places/cars.js), cut open for this chapter's camera, which flies as low as their windows. The ribs over our heads
// and the beams between two cars go, and every other strap with them. On our own train the whole left side goes too, down to the sills:
// the camera looks in from there, across the car, at the windows on the right and at the other train behind them
import * as THREE from 'three';
import { seen } from 'places/stand.js';

const M = new THREE.Matrix4(), done = new Map(), SILL = 1.44;
const cut = (o, key, keep) => { const g = o.geometry, k = g.uuid + key; if (!done.has(k)) { const A = g.attributes.position, I = g.index || { count: A.count, getX: (i) => i }, Q = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], m = (f) => (f.call(A, t[0]) + f.call(A, t[1]) + f.call(A, t[2])) / 3; if (keep(m(A.getX), m(A.getY), m(A.getZ), t.map(j => A.getY(j)))) Q.push(...t); } const q = g.clone(); q.setIndex(Q); done.set(k, q); } o.geometry = done.get(k); };
// solo: there is no second train
// the same shape with everything over the sill pressed down onto it, on the sides asked for: a clean edge where the wall ends
const press = (o, key, side, at = SILL) => { const g = o.geometry, k = g.uuid + key; if (!done.has(k)) { const n = g.clone(), A = n.attributes.position; for (let i = 0; i < A.count; i++) if (side(A.getX(i)) && A.getY(i) > at) A.setY(i, at); n.computeBoundingSphere(); done.set(k, n); } o.geometry = done.get(k); };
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
  const gone = (o) => { const [a, b] = look; W.each((t) => { o.userData.off = t > a + 0.5 && t < b + 1.2; o.visible = !o.userData.off; }); };      // (whoever else switches these on and off asks userData.off)
  const low = (ys) => Math.max(...ys) < SILL + 0.1;
  for (const o of all) { const me = ours.has(o), side = me ? ' open' : '';
    if (o.name === 'car fittings') { const keep = (x, y, z, ys) => !(y > 3.5 && Math.abs(x) < 6.2) && !(me && x > 4.4 && !low(ys)); if (me && look) { const up = o.clone(); up.geometry = o.geometry; cut(up, side + ' up', (x, y, z, ys) => keep(x, y, z, ys) && !low(ys)); W.add(up); gone(up); cut(o, side + ' down', (x, y, z, ys) => keep(x, y, z, ys) && low(ys)); } else cut(o, side, keep); }
    else if (/strap/.test(o.name)) { cut(o, side, (x, y, z) => Math.round((z + 100) / 0.66) % 2 === 0 && !(me && x > 0)); if (me && look) gone(o); }
    else if (me && look && o.name === 'car lamps') { cut(o, side, (x) => x < 0); gone(o); }
    else if (o.name === 'car bench') cut(o, '', (x, y) => y < 2.15);
    else if (me && /wall|glass|notice|lamps/.test(o.name)) {
      if (look) { const up = o.clone(); up.geometry = o.geometry; cut(up, ' upper right', (x, y, z, ys) => x < 0 && !low(ys)); up.name = o.name; up.renderOrder = o.renderOrder; up.castShadow = false; W.add(up); const [a, b] = look, y0 = up.position.y; W.each((t) => { const k = Math.min(1, Math.max(0, (t - a) / 1.6)) * (1 - Math.min(1, Math.max(0, (t - b) / 1.6))), e = k * k * (3 - 2 * k); up.position.y = y0 - 3.4 * e; up.visible = e < 0.99; }); }
      press(o, ' left', (x) => x > 0, look ? 0.4 : SILL); if (look) press(o, ' right', () => true); }
    else if (o.name === 'bellows') { const A = o.geometry.attributes.position, x0 = A.getX(0), z0 = A.getZ(0); if (!cars.slice(0, mineN).some(c => Math.hypot(c.x - x0, c.z - z0) < 17)) continue; const c = cars.slice(0, mineN).reduce((a, b) => Math.hypot(a.x - x0, a.z - z0) < Math.hypot(b.x - x0, b.z - z0) ? a : b); const s = Math.sin(c.ry), k = Math.cos(c.ry); cut(o, side, (x, y, z, ys) => Math.max(...ys) < 3.92 && (-(x - c.x) * k + (z - c.z) * s > -4 || low(ys))); if (look) { const up = o.clone(); up.geometry = o.geometry; cut(up, ' up', (x, y, z, ys) => !low(ys)); cut(o, ' down', (x, y, z, ys) => low(ys)); W.add(up); gone(up); } } }
  if (look) near(W, T, all.filter((o) => o.isInstancedMesh && /^car |straps/.test(o.name) && !ours.has(o)), look);
  return T;
}
// while they look at each other the other train is close beside ours, and big: its side fills the picture, door by door. It comes up
// from the right, stays level for a moment, and falls back again; the distant one is not drawn as long as this one hides it.
// T.near(o, …) puts somebody behind the pane of its middle door
const BIG = 2.7;
function near(W, T, other, [a, b]) {
  const mid = (a + b) / 2 + 0.6, find = (x, tall) => { let best = null; for (let i = 0; i < T.cars.length / 2; i++) for (let u = -13; u <= 13; u += 0.5) { const q = T.inside(i, u, 8.4), v = seen(mid, q.x, 3, q.z, tall), l = Math.abs(v[0] - x); if (v[2] > 0 && (!best || l < best.l)) best = { l, i, u, q }; } return best; }, best = find(0.6, false), up = find(0.42, true);
  const g = new THREE.Group(), c = T.cars[best.i], s = Math.sin(c.ry), k = Math.cos(c.ry), H = 7.74 * BIG, q = T.inside(best.i, best.u - 0.625 * BIG, 8.4 + H), one = new THREE.Matrix4(); g.name = 'the other train, near'; W.add(g, q.x, q.z, { y: -0.9, ry: c.ry }); const x0 = g.position.x, z0 = g.position.z, aside = (up.q.x - best.q.x) * s + (up.q.z - best.q.z) * k;      // (held upright, the phone shows another door in its middle)
  for (const name of ['car wall', 'car glass', 'car notice']) { const o = other.find((w) => w.name === name), m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; if (name === 'car wall') m.emissive = new THREE.Color(0x6a5f52); const im = new THREE.InstancedMesh(o.geometry, name === 'car wall' ? m : o.material, 1); im.setMatrixAt(0, one.makeScale(BIG, BIG, BIG)); im.frustumCulled = false; im.name = name; im.renderOrder = o.renderOrder; g.add(im); }
  const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  W.each((t) => { const on = t > a - 0.6 && t < b + 1.6; g.visible = on; for (const o of other) if (/wall|glass|notice|fittings|strap|bench|lamps/.test(o.name)) { o.userData.off = t > a + 1.9 && t < b; o.visible = !o.userData.off; } if (!on) return; const u = 62 * (1 - sm((t - a + 0.6) / 2.8)) - 62 * sm((t - b + 0.6) / 2.2) ** 1.5 - (innerHeight > innerWidth ? aside : 0); g.position.x = x0 - s * u; g.position.z = z0 - k * u; });
  T.near = (o, { size = 7.6, top = 2.93 } = {}) => { o.scale.setScalar(size); o.position.set(H - 2.2, top * BIG - 1.68 * size, 0.625 * BIG); o.rotation.y = Math.PI / 2; g.add(o); o.traverse((m) => { m.frustumCulled = false; }); };
}
