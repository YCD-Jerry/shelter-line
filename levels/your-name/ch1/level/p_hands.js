// Two hands held out to each other, his from a crossing, over the last white bar, hers from the grass, the kerb between
// them. Seen from above and from far enough. Nobody taps: the line goes on, straight past them.
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { mitsuha, taki } from 'places/duo.js';
import { silhouette } from 'places/silhouette.js';
import { groundMat } from 'engine/ground.js';
import { sheet, grass, midline, corners, wave, smooth, PI } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { ASPHALT, stripes } from 'places/city.js';
import { swardMat } from 'places/sward.js';
import { way } from 'places/way.js';
import { horizon } from 'places/horizon.js';

const BIG = 3.0;      // (a little larger than people are here: seen from above one is short)
export function* hands(W, B0, B1) {
  const TURN = B0 + 3.1, L = midline(B0, B1, { w: 4 }), m = L.mid(TURN), S = 120, side = (x, z) => (x - m.x) * m.dx + (z - m.z) * m.dz;        // side: before (< 0) and after the middle
  const road = mesh(new THREE.PlaneGeometry(1600, 90).rotateX(-PI / 2), groundMat(ASPHALT, { colour: 0x7c828c, name: 'crossing' }), 0, 0, 0, false); road.receiveShadow = true; road.name = 'crossing'; W.add(road, m.x - m.dx * 45, m.z - m.dz * 45, { ry: Math.atan2(m.dx, m.dz) });
  { const P = [], RY = Math.atan2(m.dx, m.dz); for (let u = -46; u < -3; u += 2.6) P.push([m.x + m.dx * u, m.z + m.dz * u, 34, 1.35, RY]); W.add(stripes(P, { op: 0.96 }), 0, 0, { y: 0.02 }); }
  const kerb = mesh(new THREE.BoxGeometry(1600, 0.3, 0.8), new THREE.MeshStandardMaterial({ color: 0xc4c0b8, roughness: 0.9 }), 0, 0, 0, false); kerb.name = 'kerb'; W.add(kerb, m.x - m.dx * 0.4, m.z - m.dz * 0.4, { y: -0.1, ry: Math.atan2(m.dx, m.dz) }); yield;
  const C = [0x8abf4c, 0x5f9e44, 0xb8d468].map(c => new THREE.Color(c)), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.11, 4) - 0.5) * 4)).lerp(C[2], smooth((wave(x, z, 0.07, 1) - 0.5) * 4)), H = (x, z) => side(x, z) < 0 ? -0.6 : 0.02;
  sheet(W, { x0: m.x - S, z0: m.z - S, w: 2 * S, d: 2 * S, step: 1.5, h: H, tone, mat: swardMat(), name: 'grass', hole: (x, z) => side(x, z) < -1 }); way(W, B0 - 1.2, TURN, { kind: 'city' }); way(W, TURN, B1 + 1, { kind: 'earth' });
  grass(W, { x0: m.x - 60, z0: m.z - 60, w: 120, d: 120, tone, kinds: ['turf', 'low'], keep: (x, z) => side(x, z) < 1 || W.gap(x, z) < 1.1 || L.off(x, z) > 26 ? 0 : wave(x, z, 0.2, 9) > 0.48 ? 2 : 1 }); yield;
  { const far = mesh(new THREE.PlaneGeometry(1600, 800).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x86b04c, roughness: 1 }), 0, 0, 0, false); far.receiveShadow = false; far.name = 'the meadow further off'; W.add(far, m.x + m.dx * 402, m.z + m.dz * 402, { y: -0.12, ry: Math.atan2(m.dx, m.dz) }); } horizon(W, m.x, m.z, 6, B0, B1, { round: true, turn: 0.9 });
  // the two of them stand small beside the way (Jerry, 26 Dec: no faces and no hands before the lens), he at the end of the crossing, she where
  // the grass begins, a hand held out to each other over the kerb; the late sun is behind them and lays their shadows toward the way
  for (const [o, d] of [[taki({ look: 'uniform', pose: 'reach' }), -0.62], [mitsuha({ look: 'uniform', pose: 'reach' }), 0.62]]) {
    silhouette(o, { dark: 0x10183a, pale: 0x34486c, edge: 0xfff0d0, k: 0.5, own: 0.55 }); o.scale.setScalar(BIG); o.userData.level(0, BIG); W.add(o, 0, 0, { ry: Math.atan2(m.dx, m.dz) + (d < 0 ? 0 : PI) });
    W.each((b) => { o.visible = b > B0 - 1 && b < B1 + 0.5; const off = innerWidth > innerHeight ? 8.5 : 5.6; o.position.set(m.x + m.dx * (d * BIG - 0.4) - m.dz * off, 0, m.z + m.dz * (d * BIG - 0.4) + m.dx * off); }); }
  { const lit = stretch(W, B0, B1, { colour: 0xffffff, power: 0.8, half: 0.5 }); for (const q of corners(B0, B1)) W.onTap(q.beat, () => lit.go(q)); } yield;
}
