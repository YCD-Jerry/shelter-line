// The bridge over the narrow end of the lake: water on both sides, right up to the piers, so still that the comet is there twice.
// Pale stone, low rails, a lantern on every post; each one lights when she is near.
import { THREE, country, edge, hard, railing, STONE, smooth, clamp, wave, PI } from './vista.js';
import { corners, ring } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { paintedTree } from 'places/woods.js';
import { sections, toXZ } from 'engine/road.js';
import { Kit, craft, box, PAINT, METAL, mesh, glow, tween, ease, once } from 'models/core.js';

export function* bridge(W, b0, b1, { seed = 9 } = {}) {
  const LAKE = -6, prof = (r, b, n, m) => { const on = Math.max(smooth((b0 - 4 - b) / 5), smooth((b - b1 - 7) / 5)), u = Math.abs(r); return -13 + 11.5 * on * (1 - smooth((u - 16) / 26)) + 52 * smooth((u - 120 - 60 * m) / 70) * (0.35 + 0.8 * m); };
  const C = yield* country(W, b0, b1, { prof: (r, b, n, m) => prof(r, b, n, m), lake: LAKE, seed, far: 210, lawn: null, close: 0.1, tone: (r, b, c, y) => { if (y < LAKE + 1.4) c.lerp(STONE, 0.5); }, wood: [['cedar', -125, -250, 1000, 11, 0.9], ['cedar', 125, 250, 1000, 11, 0.9], ['cedar', 160, 256, 900, 7, 0.5]], bare: true }), { L, H, r } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'boards', glow: 0.16 }); yield;
  // the deck: a thick band that carries the road, stone along its edges, piers under it
  const A = b0 - 5, B = b1 + 8, S = sections(A, B), P = [], I = [], prf = [[-1.75, 0.10], [-1.75, 0.34], [-1.15, 0.34], [-1.15, -0.01]], row = (q) => { const O = [[q.lo - 1.75, -1.2], ...prf.map(([d, y]) => [q.lo + d, y]), ...prf.slice().reverse().map(([d, y]) => [q.hi - d, y]), [q.hi + 1.75, -1.2]]; return O.map(([v, y]) => { const [x, z] = toXZ(q.u, v); return [x, y, z]; }); };
  const n = 10; S.forEach((q, i) => { row(q).forEach(p => P.push(...p)); if (i) for (let j = 0; j < n - 1; j++) { const a = (i - 1) * n + j, c = i * n + j; I.push(a, a + 1, c, a + 1, c + 1, c); } });
  { const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setIndex(I); const g = g0.toNonIndexed(); g.computeVertexNormals(); const o = mesh(g, new THREE.MeshStandardMaterial({ color: 0xa7a49c, roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, true); o.receiveShadow = true; o.name = 'the bridge'; W.add(o, 0, 0, { y: -0.03 }); } yield;
  { const k = new Kit(3); k.add(box(2.2, 7, 9, 0.2), 0x8f8c86, PAINT, 0, -4.6, 0); k.add(box(3, 0.9, 10.5, 0.2), 0x9c9992, PAINT, 0, -1.4, 0); const p = craft(k.geo(0.1)), l = []; for (let b = A + 1; b < B; b += 3.4) { const q = L.mid(b); l.push([q.x, 0, q.z, Math.atan2(q.dx, q.dz) + PI / 2, 1]); } p.name = 'piers'; p.userData.hangs = 'in the lake'; W.many(p, l); }
  const post = (() => { const k = new Kit(6); k.add(box(0.36, 1.5, 0.36, 0.04), 0xc9c5ba, PAINT, 0, 0.75, 0); k.add(box(0.52, 0.14, 0.52, 0.04), 0xdad6cb, PAINT, 0, 1.55, 0); k.add(box(0.46, 0.1, 0.46, 0.03), 0x3a3430, METAL, 0, 2.2, 0); return craft(k.geo(0.15)); })(); post.name = 'posts of the bridge';
  const list = []; for (const s of [-1, 1]) { const e = edge(A, B, s, 1.45, 1.6); railing(W, e, { heights: [0.5, 0.8], post: 0.86, colour: 0xd6d2c6, thick: 0.12, tall: 0.14, y: 0.28, name: 'rail of the bridge' }); e.forEach((q, i) => { if (i % 5 === 2) list.push([...q, s]); }); }
  hard(W, W.many(post, list.map(([x, z, t]) => [x, 0.28, z, t, 1]))); yield;
  // the lanterns on them: one draw; each has its own brightness
  { const g = once('bridgelantern', () => new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10)), m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), im = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), lit = new THREE.Color(2.4, 1.35, 0.55), off = new THREE.Color(0.10, 0.10, 0.13), c = new THREE.Color(), on = list.map(([x, z]) => (x + z)), S2 = Math.SQRT1_2; const h = list.map(([x, z], i) => { im.setMatrixAt(i, M.makeTranslation(x, 2.12, z)); im.setColorAt(i, off); const l = W.lamp(x, z, { colour: 0xffa858, reach: 7, k: 0.9, on: false }); return { l, b: L.loc(x, z).b }; });
    im.name = 'lanterns of the bridge'; im.userData.hangs = 'on the posts'; im.computeBoundingSphere(); W.add(im); W.each((b) => { if (b < b0 - 6 || b > b1 + 9) return; h.forEach((q, i) => { const k = smooth((b - q.b + 5) / 1.4); im.setColorAt(i, c.copy(off).lerp(lit, k)); q.l.st.k = k; }); im.instanceColor.needsUpdate = true; }); } yield;
  // where it comes to land again: pines, and a few lights between them
  { const l = [], f = []; for (let i = 0; i < 700 && l.length < 120; i++) { const b = b1 + 5 + 16 * r(), q = L.bank(b, (r() < 0.5 ? -1 : 1) * (7 + 30 * r())), y = H(q.x, q.z), k = 0.7 + 0.5 * r(); if (y < LAKE + 0.6 || W.gap(q.x, q.z) < 3.4 || !W.clear(q.x, q.z, { hw: 1.6, H: 9 * k, y })) continue; if (l.length % 9 === 4) f.push([q.x, y + 1.6, q.z]); l.push([q.x, y - 0.2, q.z, 0, k]); } W.many(paintedTree('cedar', 4, 9), l, { shadow: false });
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5), fog: false }), Math.max(1, f.length)), M = new THREE.Matrix4(); f.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p))); im.count = f.length; im.name = 'lights on the shore'; im.userData.hangs = 'on their posts'; im.computeBoundingSphere(); W.add(im); } yield;
  const air = motes(W, { colour: 0xbfe0ff, seed: 3, size: 0.09, n: 110, op: 0.6, drift: [0.1, 0.1, 0.1] });
  for (const q of corners(b0, b1)) { const o = ring(W, q.x, q.z, { R: 5, colour: 0xffc890, power: 0.5 }), p = q.ahead(2.2); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 12); }); }
  yield; return C;
}
