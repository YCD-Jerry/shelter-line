// Two hands held out to us, one after the other: his over a crossing, the white bars under him; hers over the grass. Seen from
// above, the hand nearest. Nobody taps: the line goes on below, straight past them.
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { mitsuha, taki } from 'places/duo.js';
import { groundMat } from 'engine/ground.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { LIFE } from 'places/size.js';
import { sheet, grass, midline, corners, wave, smooth, PI } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { ASPHALT, stripes } from 'places/city.js';
import { swardMat } from 'places/sward.js';
import { way } from 'places/way.js';
import { horizon } from 'places/horizon.js';

export function* hands(W, B0, B1) {
  const TURN = B0 + 3.1, L = midline(B0, B1, { w: 4 }), m = L.mid(TURN), S = 120, side = (x, z) => (x - m.x) * m.dx + (z - m.z) * m.dz;        // side: before (< 0) and after the middle
  const road = mesh(new THREE.PlaneGeometry(1600, 90).rotateX(-PI / 2), groundMat(ASPHALT, { colour: 0x7c828c, name: 'crossing' }), 0, 0, 0, false); road.receiveShadow = true; road.name = 'crossing'; W.add(road, m.x - m.dx * 45, m.z - m.dz * 45, { ry: Math.atan2(m.dx, m.dz) });
  { const P = [], RY = Math.atan2(m.dx, m.dz); for (let u = -46; u < -3; u += 2.6) P.push([m.x + m.dx * u, m.z + m.dz * u, 34, 1.35, RY]); W.add(stripes(P, { op: 0.96 }), 0, 0, { y: 0.02 }); }
  const kerb = mesh(new THREE.BoxGeometry(1600, 0.3, 0.8), new THREE.MeshStandardMaterial({ color: 0xc4c0b8, roughness: 0.9 }), 0, 0, 0, false); kerb.name = 'kerb'; W.add(kerb, m.x - m.dx * 0.4, m.z - m.dz * 0.4, { y: -0.1, ry: Math.atan2(m.dx, m.dz) }); yield;
  const C = [0x8abf4c, 0x5f9e44, 0xb8d468].map(c => new THREE.Color(c)), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.11, 4) - 0.5) * 4)).lerp(C[2], smooth((wave(x, z, 0.07, 1) - 0.5) * 4)), H = (x, z) => side(x, z) < 0 ? -0.6 : 0.02;
  sheet(W, { x0: m.x - S, z0: m.z - S, w: 2 * S, d: 2 * S, step: 1.5, h: H, tone, mat: swardMat(), name: 'grass', hole: (x, z) => side(x, z) < -1 }); way(W, B0 - 1.2, TURN, { kind: 'city' }); way(W, TURN, B1 + 1, { kind: 'earth' });
  grass(W, { x0: m.x - 60, z0: m.z - 60, w: 120, d: 120, tone, kinds: ['turf', 'low'], keep: (x, z) => side(x, z) < 1 || W.gap(x, z) < 1.1 || L.off(x, z) > 26 ? 0 : wave(x, z, 0.2, 9) > 0.48 ? 2 : 1 }); yield;
  { const far = mesh(new THREE.PlaneGeometry(1600, 800).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x86b04c, roughness: 1 }), 0, 0, 0, false); far.receiveShadow = false; far.name = 'the meadow further off'; W.add(far, m.x + m.dx * 402, m.z + m.dz * 402, { y: -0.12, ry: Math.atan2(m.dx, m.dz) }); } horizon(W, m.x, m.z, 6, B0, B1, { round: true, turn: 0.9 });
  // the two, held before the lens while the ground goes by under them: the hand nearest, the face behind it, the feet out of the
  // picture (upright: low in the picture and a little further off, so that the head of the line and all the way before it stay free above them). He is seen from above, she level: tip says by how much
  for (const [o, b0, b1, tip, h0, sw, yaw, tallYaw = yaw] of [[taki({ look: 'uniform', pose: 'grab' }), B0 + 0.3, TURN, 0.38, 1.50, 0.50, -0.10], [mitsuha({ look: 'uniform', pose: 'grab' }), TURN, B1 - 0.3, 0.06, 1.38, 0.34, -0.42, -0.05]]) { const k = LIFE; o.scale.setScalar(k); W.add(o, 0, 0); o.userData.hangs = 'held out to the camera'; o.name = 'the hand held out'; o.traverse(q => { q.castShadow = false; });
    const f = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), up = new THREE.Vector3(), z = new THREE.Vector3(), m4 = new THREE.Matrix4();
    W.each((b) => { o.visible = b > b0 && b < b1; if (!o.visible) return; const wide = innerWidth > innerHeight, c = poseAt(focusAt(b, !wide), 0, b, !wide); f.set(c.t[0] - c.p[0], c.t[1] - c.p[1], c.t[2] - c.p[2]).normalize(); R.set(-f.z, 0, f.x).normalize(); U.crossVectors(R, f);
      up.copy(U).multiplyScalar(Math.cos(tip)).addScaledVector(f, -Math.sin(tip)); z.crossVectors(R, up).multiplyScalar(-1).negate(); z.copy(f).multiplyScalar(-Math.cos(tip)).addScaledVector(U, -Math.sin(tip)); m4.makeBasis(new THREE.Vector3().crossVectors(up, z), up, z); o.quaternion.setFromRotationMatrix(m4); o.rotateY(wide ? yaw : tallYaw);
      const e = (b - b0) / (b1 - b0), d = (wide ? 1.12 : 1.8) * k * (1.1 - 0.14 * e), s = (wide ? sw : 0.0) * k; o.position.set(...c.p).addScaledVector(f, d).addScaledVector(R, s).addScaledVector(U, (wide ? 0.06 : -0.60) * k).addScaledVector(up, -h0 * k); }); }
  { const lit = stretch(W, B0, B1, { colour: 0xffffff, power: 0.8, half: 0.5 }); for (const q of corners(B0, B1)) W.onTap(q.beat, () => lit.go(q)); } yield;
}
