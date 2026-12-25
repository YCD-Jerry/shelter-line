// Where a picture of this chapter is a picture of the sky, the city steps back out of it. Each of these lets a place build first,
// and then takes away what stands in the view: `yield* open(W, city(...), { ... })`.
import * as THREE from 'three';
import { midline } from 'places/land.js';
import { towers, glassMat } from 'places/city.js';
import { rng, held, Kit, craft, METAL } from 'models/core.js';
import { makeCherry, makeTree } from 'models/plants.js';
import { makeHouse } from 'models/street.js';
import { focusAt, poseAt } from 'engine/camera.js';
import { posAt } from 'engine/path.js';

const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), C = new THREE.Color();
// b: the beats of the view; towers inside `half` radians of its middle are cut down to `tall` radians over the horizon (each a little
// differently), and grow back over the next `soft`. near: none at all closer than this. row: [from, to] beats where the front row of
// houses is taken out too, on both sides or on one (side 1: the right)
export function* open(W, build, { b = [], back = 22, eye = 8, half = 0.6, tall = 0.12, soft = 0.35, near = 0, row = null, side = 0 }) {
  const was = new Set(), gone = []; W.scene.traverse(o => { was.add(o); }); yield* build;
  const eyes = b.map(x => { const m = midline(x - 6, x + 6, { w: 5 }).mid(x); return { x: m.x - Math.SQRT1_2 * back, z: m.z - Math.SQRT1_2 * back }; }), yaw = Math.PI / 4 + 0.1, L = row && midline(row[0], row[1], { w: 2 });
  const in_ = (x, z) => { const l = L.loc(x, z); return l.b > row[0] && l.b < row[1] && l.r * side >= 0; };
  W.scene.traverse(o => { if (was.has(o)) return; if (row && !o.isInstancedMesh && /shop/.test(o.name) && in_(o.position.x, o.position.z)) o.visible = false; if (!o.isInstancedMesh) return; const tower = /tower|tall one/.test(o.name), house = row && /shop/.test(o.name); if (!tower && !house) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); let most = 1e9;
      if (house) { if (in_(p.x, p.z)) most = -1; }
      else for (const e of eyes) { const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) - s.x * 0.5; let a = Math.atan2(dz, dx) - yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d < near) most = -1; else if (a < half + soft) most = Math.min(most, eye + Math.max(10, d) * (tall + Math.max(0, a - half) * 1.4) * (0.72 + 0.56 * ((i * 0.618) % 1))); }
      if (p.y + s.y <= most) continue; if (o.name === 'the tall one') gone.push([p.x, p.z]); if (p.y > most - 3) s.setScalar(1e-4); else s.y = most - p.y; o.setMatrixAt(i, M.compose(p, q, s)); }
    // (what is taken out is not drawn at all, not drawn small)
    if (house) { let n = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); if (Math.abs(M.elements[5]) < 1e-3) continue; o.setMatrixAt(n, M); if (o.instanceColor) { o.getColorAt(i, C); o.setColorAt(n, C); } n++; } o.count = n; if (!n) o.visible = false; }
    o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); });
  // (its spire and its clock are a thing of their own)
  for (const o of [...W.root.children]) if (!was.has(o) && !o.isInstancedMesh && gone.some(g => Math.hypot(o.position.x - g[0], o.position.z - g[1]) < 0.5)) o.visible = false;
}

// the city from high up: hundreds of low roofs to the edge of the sky, and a few towers that stand out of them. stand: [metres on, metres to the right, width, height]
export function lowCity(W, b, { from = 34, to = 330, n = 420, seed = 5, stand = [], tone = 1, lit = 0.03, wide = 1.15, row = null, side = 0, round = null, off = 62 } = {}) {
  const r = rng(seed), m = midline(b - 6, b + 6, { w: 5 }).mid(b), T = [];
  for (let i = 0; i < n; i++) { const d = from + (to - from) * Math.pow(r(), 0.8), a = Math.PI / 4 + 0.1 + (r() - 0.5) * 2 * wide, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (W.gap(x, z) < off) continue; const w = 7 + r() * 9; T.push([x, z, w, w * (0.7 + r() * 0.6), 3 + r() * 5 + (r() < 0.12 ? 8 + d * 0.03 : 0), Math.PI / 4 + (r() - 0.5) * 0.5]); }
  for (const [d, right, w, h] of stand) T.push([m.x + Math.SQRT1_2 * (d - right), m.z + Math.SQRT1_2 * (d + right), w, w, h, Math.PI / 4]);
  // close by they are houses with roofs, in two crooked rows, a gap here and there
  if (row) { const L = midline(row[0], row[1], { w: 2 }), P = [[], [], []]; for (const [k, q0] of [[0, 20], [1, 34]]) for (const e of side ? [side] : [-1, 1]) for (let x = row[0] + k * 0.5; x < row[1]; x += 1.75 + r() * 0.5) { const c = L.bank(x, e * (q0 + r() * 2.5)); if (W.gap(c.x, c.z) < 15 || r() < 0.08) continue; P[Math.floor(r() * 3)].push([c.x, 0.24, c.z, c.ry + (e < 0 ? Math.PI / 2 : -Math.PI / 2) + (r() < 0.25 ? Math.PI / 2 : 0), 1.25 + r() * 0.3]); }
    P.forEach((list, i) => W.many(makeHouse({ seed: 2 + i, floors: 1 + (i > 0) }), list, { shadow: false })); }
  // the round one of green glass: a drum that swells a little in the middle, belted with floors, its top cut off aslant
  if (round) { const [d, right, w, h] = round, g = new THREE.Group(), pts = Array.from({ length: 15 }, (_, i) => new THREE.Vector2(w * (0.86 + 0.14 * Math.sin(Math.PI * (0.12 + 0.8 * i / 14))), h * i / 14)), body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glassMat(0x2f9aa6, 0.55)), k = new Kit(3); for (let y = 3.4; y < h; y += 3.4) k.add(new THREE.CylinderGeometry(1, 1, 0.5, 40, 1, true), 0xbfe6e6, METAL, 0, y, 0, { sx: w * (0.87 + 0.14 * Math.sin(Math.PI * (0.12 + 0.8 * y / h))), sz: w * (0.87 + 0.14 * Math.sin(Math.PI * (0.12 + 0.8 * y / h))) });
    k.add(new THREE.CylinderGeometry(w * 0.7, w * 0.84, 3.5, 40), 0x8fc4c8, METAL, 0, h + 1.7, 0); g.add(body, craft(k.geo(0))); g.name = 'the round tower'; g.traverse(o => { o.castShadow = false; }); W.add(g, m.x + Math.SQRT1_2 * (d - right), m.z + Math.SQRT1_2 * (d + right)); }
  return T.length ? towers(W, T, { lit, seed, tone, name: 'roofs', shadow: false }) : null;
}

// A cherry tree has some thirty thousand leaves' worth of triangles, and one can only tell from close by. So only those beside the line
// are drawn whole; the others are the light one of the same tree. Wraps a place like `open`
export function* lightTrees(W, build, b0, b1, { ahead = 4, behind = 6 } = {}) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); yield* build; const L = midline(b0, b1, { w: 2 }), T = new Map(), full = [];
  W.scene.traverse(o => { if (!was.has(o) && o.isInstancedMesh && /^(cherry|tree)$/.test(o.name) && o.castShadow && o.geometry.index?.count > 60000) full.push(o); });
  const at = new Set(); for (const o of full) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); at.add(p.x.toFixed(2) + ',' + p.z.toFixed(2)); }
  // both parts of such a tree, wood and crown, each as a mesh of its own that can be put away
  const all = []; W.scene.traverse(o => { if (!was.has(o) && o.isInstancedMesh && /^(cherry|tree)$/.test(o.name) && o.castShadow) all.push(o); });
  for (const o of all) { let mine = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); const k = p.x.toFixed(2) + ',' + p.z.toFixed(2); if (!at.has(k)) continue; mine = true; const t = T.get(k) || { b: L.loc(p.x, p.z).b, x: p.x, y: p.y, z: p.z, ry: new THREE.Euler().setFromQuaternion(q, 'YXZ').y, s: s.x, near: [], far: null, kind: o.name }; T.set(k, t);
      const m = new THREE.Mesh(o.geometry, o.material); for (const h of ['onBeforeShadow', 'onAfterShadow', 'onBeforeRender', 'onAfterRender']) if (Object.hasOwn(o, h)) m[h] = o[h]; m.castShadow = m.receiveShadow = true; m.name = o.name; m.quaternion.copy(q); m.scale.copy(s); held(W.add(m, p.x, p.z, { y: p.y })); t.near.push(m); }
    if (mine) o.visible = false, o.count = 0; }
  for (const t of T.values()) { t.far = t.kind === 'cherry' ? makeCherry({ seed: 1, far: true }) : makeTree({ seed: 4, height: 7.4, style: 'round', far: true }); t.far.scale.multiplyScalar(t.s); held(W.add(t.far, t.x, t.z, { y: t.y, ry: t.ry })); }
  const show = (b) => { for (const t of T.values()) { const near = t.b < b + ahead && t.b > b - behind; for (const m of t.near) m.visible = near; t.far.visible = !near; } }; show(b0); W.each(show); yield;
}

// The camera flies low behind the line, over the heads of the crowd: whoever would stand right before the lens is taken out, on a wide
// screen and on an upright phone. near: metres round the camera's own way, and round the sight from it to the line
export function* lens(W, build, b0, b1, { near = 9.5, slim = 1.5 } = {}) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); yield* build; const E = [];
  for (const tall of [false, true]) for (let b = b0; b <= b1; b += 0.5) { const c = poseAt(focusAt(b, tall), 0, b, tall), l = posAt(b); E.push([c.p[0], c.p[2], l.x, l.z, c.p[1], b]); }
  const out = (x, z, b) => E.some(([cx, cz, lx, lz, , at]) => { if (b !== undefined && Math.abs(at - b) > 0.3) return false; const dx = lx - cx, dz = lz - cz, t = ((x - cx) * dx + (z - cz) * dz) / (dx * dx + dz * dz), side = Math.hypot(cx + dx * t - x, cz + dz * t - z); return Math.hypot(x - cx, z - cz) < near && t > -0.1 || t > 0 && t < 0.86 && side < slim; });
  // (a wire that passes the lens within a few metres is a dark bar across the sky: that bit of it is left out)
  W.scene.traverse(o => { if (was.has(o) || !o.isMesh || o.name !== 'wires') return; const A = o.geometry.attributes.position, I = o.geometry.index, keep = [], far = (i) => !E.some(e => Math.hypot(A.getX(i) - e[0], A.getY(i) - e[4], A.getZ(i) - e[1]) < 8); for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (t.every(far)) keep.push(...t); } o.geometry.setIndex(keep); });
  // Those who were put there are taken out now; the others find their ways only when the whole level stands, and then places/folk.js asks for each of them (W.lens): whoever would come before the lens at
  // some beat is not there. (Taken out picture by picture instead, they were back for one picture whenever the crowd was settled anew, and their shadows never left)
  W.scene.traverse(o => { if (was.has(o) || !o.isInstancedMesh || !/^people( far| in the water)?$/.test(o.name)) return; const I = o.instanceMatrix, a = I.array; for (let k = 0; k < o.count * 16; k += 16) if (a[k + 5] !== 0 && out(a[k + 12], a[k + 14])) { for (let e = 0; e < 11; e++) a[k + e] = 0; I.needsUpdate = true; } });
  (W.lens ||= []).push({ from: b0, to: b1, out });
}
