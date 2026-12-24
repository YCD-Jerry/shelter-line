// The way up to the school on the hill, where nothing can reach them: the whole town is on its way there. They walk on both
// sides, everyone with a paper lantern, and far ahead the same lights go on up the slope in long bends. She runs between them.
import { THREE, country, beside, posts, EARTH, STONE, once, rng, smooth, lerp, clamp, wave, PI, TAU } from './vista.js';
import { corners, ring } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { crowd } from 'places/folk.js';
import { Kit, craft, box, PAINT, mesh, glow } from 'models/core.js';

// a lantern on a short stick in the hand of everyone who stands: [x, z, turn, walks, size]
function lanterns(W, list) {
  const g = once('handlantern', () => new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.25, 1)), m = once('handlanternm', () => new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })), o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(([x, z, t, , s], i) => { const k = 2.1 * s, a = -0.27 * k, f = 0.24 * k; o.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x + a * Math.cos(t) + f * Math.sin(t), 0.62 * k, z - a * Math.sin(t) + f * Math.cos(t))); o.setColorAt(i, c.set([0xffa040, 0xffb458, 0xff8a34][i % 3]).multiplyScalar(2.2)); });
  o.name = 'lanterns in their hands'; o.userData.hangs = 'in their hands'; o.computeBoundingSphere(); W.add(o);
}
export function* climb(W, b0, b1, { seed = 8 } = {}) {
  const LAKE = -26, r0 = rng(seed), TOP = b1 + 13;                  // (the hill of the school lies to the left, past the end)
  const hill = (b, r) => 21 * Math.exp(-(((b - TOP) / 12) ** 2)) * smooth((-r - 5) / 28);
  const prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 13 ? 0 : 0.2 * Math.min(u - 13, 60) * (0.7 + 0.6 * n) + hill(b, r); } return r < 12 ? 0 : -0.55 * Math.min(r - 12, 26) * (0.8 + 0.4 * n) - 24 * smooth((r - 34) / 34) + 44 * smooth((r - 180) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, far: 190, lawn: [6.5, 22], tone: (r, b, c) => { if (Math.abs(r) < 10) c.lerp(EARTH, 0.4 * smooth((10 - Math.abs(r)) / 4)); },
    wood: [['maple', -14, -30, 26, 7], ['broad', -20, -60, 120, 8], ['cedar', -34, -75, 150, 13], ['cedar', 26, 46, 40, 10], ['cedar', 184, 250, 900, 11, 0.9], ['cedar', 219, 256, 900, 7, 0.5]] }), { L, H, r } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'earth', glow: 0.2 }); yield;
  // those near the way, in twos and threes, most of them looking where they go, some back at the sky
  { const list = []; for (let b = b0 - 2; b < b1 + 7; b += 0.5) { const s = r0() < 0.58 ? -1 : 1, q = beside(W, L, b, s, 5.4 + 4 * r0() ** 2, 2.3, 12); if (!q) continue; const n = r0() < 0.35 ? 3 : r0() < 0.6 ? 2 : 1; for (let i = 0; i < n; i++) { const e = L.bank(b + 0.24 * i, s * (q.r + 0.95 * i * (r0() + 0.3))); if (W.gap(e.x, e.z) > 2.25 && W.clear(e.x, e.z, { hw: 0.5, H: 3.2 }) && Math.abs(H(e.x, e.z)) < 0.5) list.push([e.x, e.z, e.ry + (r0() < 0.24 ? PI * (0.75 + 0.4 * r0()) : 0.35 * (r0() - 0.5)), 0, (r0() < 0.22 ? 0.56 : 0.78) + 0.12 * r0()]); } }
    crowd(W, list, { seed: 5, wear: 'festival', fine: 32, do: ['point', 'sky', 'turn', 'talk', 'sky', 'point', 'photo'] }); posts(W, list); lanterns(W, list.filter((_, i) => i % 5 < 3));
    // further out they run to and fro, wherever the ground beside the way is level long enough
    const fast = []; for (let b = b0 - 3; b < b1 + 6; b += 0.36) { const s = r0() < 0.5 ? -1 : 1, q = L.bank(b, s * (8.6 + 3.6 * r0())); if (Math.abs(H(q.x, q.z)) < 0.3 && W.gap(q.x, q.z) > 3) fast.push([q.x, q.z, q.ry + 0.12 * (r0() - 0.5), 2.1, 0.72 + 0.14 * r0()]); } crowd(W, fast, { seed: 11, wear: 'festival', hurry: true, fine: 26 }); } yield;
  // and those already far up: only their lights, in bends from the end of this road to the school ground
  { const P = [], c = new THREE.Color(), ball = once('farlantern', () => new THREE.IcosahedronGeometry(0.34, 1)); const path = []; for (let i = 0; i <= 5; i++) path.push([TOP - 12 + 11 * (i % 2), -9 - 6 * i]);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 46; k++) { const t = k / 46, b = lerp(path[i][0], path[i + 1][0], smooth(t)), rr = lerp(path[i][1], path[i + 1][1], t), q = L.bank(b + 0.12 * (r0() - 0.5), rr + 1.6 * (r0() - 0.5)); P.push([q.x, H(q.x, q.z) + 1.5, q.z]); }
    const im = new THREE.InstancedMesh(ball, once('farlanternm', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.25, 0.45), fog: false })), P.length), m = new THREE.Matrix4(); P.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(...p))); im.name = 'lanterns on the hill'; im.userData.hangs = 'in their hands'; im.computeBoundingSphere(); W.add(im);
    // the school on top, its long row of windows lit
    const q = L.bank(TOP, -42), k = new Kit(12), y = H(q.x, q.z); k.add(box(40, 9, 9, 0.05), 0xb9b4a8, PAINT, 0, 4.5, 0); k.add(box(41, 0.6, 10, 0.05), 0x5a616c, PAINT, 0, 9.2, 0); k.add(box(7, 4, 8, 0.05), 0xa9a498, PAINT, 0, 11, 0); const s = craft(k.geo(0.05)); s.name = 'the school'; W.add(s, q.x, q.z, { y: y - 1, ry: q.ry - PI / 2 });
    const wn = []; for (let i = 0; i < 13; i++) for (const f of [0, 1]) if (r0() < 0.8) wn.push(place2(q, (i - 6) * 2.95, 2.5 + 3.8 * f, 4.6)); const wi = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.1, 1.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.35, 0.75), side: THREE.DoubleSide, fog: false }), wn.length); wn.forEach((M, i) => wi.setMatrixAt(i, M)); wi.name = 'windows of the school'; wi.computeBoundingSphere(); W.add(wi); function place2(o, x, h, z) { const t = q.ry - PI / 2, n = new THREE.Object3D(); n.position.set(o.x + x * Math.cos(t) + z * Math.sin(t), y - 1 + h, o.z - x * Math.sin(t) + z * Math.cos(t)); n.rotation.y = t; n.updateMatrix(); return n.matrix.clone(); } } yield;
  for (let b = b0 - 1, i = 0; b < b1 + 5; b += 1.3, i++) { const q = beside(W, L, b, i % 2 ? 1 : -1, 6, 2, 9); if (q) W.lamp(q.x, q.z, { colour: 0xffa050, reach: 7, k: 0.75, on: true }); }
  const air = motes(W, { colour: 0xffb46c, seed: 5, size: 0.11, n: 150, drift: [0.15, 0.45, 0.1] });
  for (const q of corners(b0, b1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xffb070, power: 0.6 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 1.2, p.z, 14); }); }
  yield; return C;
}
