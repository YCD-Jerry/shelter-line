// The long way up to the town hall: flagstones between two rows of golden trees, nobody there, every house below it dark; at the
// end of it the one building that still has light. From the first beat one sees where she is going. At `open` its doors part.
import { THREE, country, beside, roofs, STONE, once, mesh, glow, smooth, clamp, lerp, wave, rng, PI } from './vista.js';
import { corners, ring } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { hall } from 'places/hall.js';
import { PAVING } from 'places/city.js';
import { paintedTree } from 'places/woods.js';
import { Kit, craft, box, rbox, PAINT, METAL, held, tween, ease } from 'models/core.js';
import { tarmac } from './lakeside.js';

export function* square(W, b0, b1, { seed = 11, open = 1e9, stop = b1 } = {}) {
  const LAKE = -24, prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 14 ? 0 : 1.6 * smooth((u - 14) / 0.6) + 0.34 * Math.max(0, Math.min(u, 74) - 18) * (0.7 + 0.6 * n); } return r < 14 ? 0 : -1.2 * smooth((r - 14) / 0.8) - 0.3 * Math.min(r - 14, 46) * (0.8 + 0.4 * n) - 14 * smooth((r - 58) / 24) + 46 * smooth((r - 175) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, far: 190, step: 2, lawn: [13, 24], tone: (r, b, c) => { if (Math.abs(r) < 13.6) c.copy(STONE).multiplyScalar(0.8); else if (Math.abs(r) < 15.4) c.lerp(STONE, 0.8); },
    wood: [['maple', -16, -22, 40, 8], ['broad', -17, -60, 170, 8], ['cedar', -26, -75, 170, 13], ['cedar', 18, 28, 14, 8], ['broad', 180, 250, 420, 9, 1.4]] }), { L, H, r } = C;
  yield* tarmac(W, b0 - 3, b1 + 5, { out: 4.2, colour: 0x7d818a, paint: PAVING, name: 'the square' }); way(W, b0 - 2.5, b1 + 3, { kind: 'stone', glow: 0.14 }); yield;
  // the trees in their stone boxes, a lamp post without light between every two
  { const T = [[], []], P = [], Q = []; for (let b = b0 - 2, i = 0; b < stop + 5; b += 2.5, i++) for (const s of [-1, 1]) { const q = beside(W, L, b, s, 8.2, 3.2, 13); if (!q || !W.clear(q.x, q.z, { hw: 2.2, H: 9 })) continue; P.push([q.x, 0, q.z, q.ry, 1]); T[i % 2].push([q.x, 0.4, q.z, 0, 0.9 + 0.25 * r()]); const e = L.bank(b + 1.25, s * q.r); if (W.gap(e.x, e.z) > 2.4 && W.clear(e.x, e.z, { hw: 0.4, H: 6 })) Q.push([e.x, 0, e.z, e.ry, 1]); }
    T.forEach((l, i) => W.many(paintedTree('maple', i ? 4 : 2, 9.5), l)); const k = new Kit(2); k.add(rbox(2.5, 0.7, 2.5, 0.08), 0xa9a69d, PAINT, 0, 0.35, 0); k.add(box(2.1, 0.08, 2.1, 0.02), 0x4a4038, PAINT, 0, 0.71, 0); const p = craft(k.geo(0.12)); for (const m of W.many(p, P)) m.userData.hard = { name: 'stone box' };
    const l = new Kit(3); l.add(new THREE.CylinderGeometry(0.08, 0.12, 5.6, 10), 0x3c4650, METAL, 0, 2.8, 0); l.add(new THREE.CylinderGeometry(0.34, 0.24, 0.6, 12), 0xc9d2da, PAINT, 0, 5.8, 0); l.add(new THREE.CylinderGeometry(0.1, 0.42, 0.16, 12), 0x3c4650, METAL, 0, 6.18, 0); for (const m of W.many(craft(l.geo(0.1)), Q)) m.userData.hard = { name: 'lamp post' }; } yield;
  // the dark roofs under the wall on the right
  { const T = []; for (let i = 0; i < 500 && T.length < 80; i++) { const q = L.bank(b0 - 8 + r() * (b1 - b0 + 24), 21 + 34 * r()), y = H(q.x, q.z); if (T.some(t => Math.hypot(t[0] - q.x, t[2] - q.z) < 10) || !W.clear(q.x, q.z, { hw: 4, H: 5, y })) continue; T.push([q.x, y - 0.3, q.z, q.ry + (r() < 0.5 ? 0 : PI / 2), 1]); } roofs(W, T, { lit: false }); } yield;
  // the town hall, straight ahead: its windows are lit from its own engine; the light in the door comes when somebody opens it
  const m = L.mid(stop + 11), h = hall({ seed: 3 }), k = 2.0, ry = Math.atan2(-m.dx, -m.dz), F = W.group ? h : h; h.scale.setScalar(k); h.userData.hangs = 'on its base'; W.add(h, m.x, m.z, { ry, y: 0 });
  { const l = []; for (const y of [1.95, 5.5]) for (const x of [-7.5, -4.0, 4.0, 7.5]) l.push([x, y]); const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.7, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.7), fog: false }), l.length), n = new THREE.Object3D(); l.forEach(([x, y], i) => { n.position.set(x, y, 0.075); n.updateMatrix(); im.setMatrixAt(i, n.matrix); }); im.name = 'its windows'; h.add(im);
    const st = [0, 1, 2, 3, 4].map(i => { const q = L.mid(stop + 9.4 - i * 2.4); return W.lamp(q.x, q.z, { colour: 0xffcf90, reach: 15 - i, k: 1.5 - 0.2 * i, on: i === 0 }); }), g = glow(0xffd49a, 34, 1), q = L.mid(stop + 10.4), s = held({ k: 0 }); g.name = 'the light from its door'; g.material.opacity = 0; g.material.fog = false; W.add(g, q.x, q.z, { y: 4 });
    W.at(open, () => { h.userData.open(2.4); st.forEach((l, i) => l.light(1.4 + 0.5 * i)); tween(2.6, t => { g.material.opacity = 0.7 * ease.out(t); }); }); } yield;
  const air = motes(W, { colour: 0xffd070, seed: 5, size: 0.12, n: 140, drift: [0.25, -0.35, 0.15] });
  for (const q of corners(b0, b1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xffd890, power: 0.5 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.8, p.z, 14); }); }
  yield; return { ...C, hall: h };
}
