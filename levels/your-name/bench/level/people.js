// The passers-by by themselves: ?show=class (a lesson: pupils at their desks, and a teacher who turns round at beat 8)
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { crowd, person, acts } from 'places/folk.js';
import { LIFE } from 'places/size.js';

const mat = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
export const CLASS = [{ id: 'class', len: 30, keys: [[0, ...light.noon]], *build(W, a) {
  const c = posAt(a + 6), x0 = c.x + 7, z0 = c.z + 2, wood = mat(0xd9b07c), steel = mat(0x98a2ab), board = mat(0x2f5a48), box = (m, w, h, d, x, y, z) => { const o = mesh(new THREE.BoxGeometry(w * LIFE, h * LIFE, d * LIFE), m, 0, 0, 0, true); o.receiveShadow = true; W.add(o, x0 + x * LIFE, z0 + z * LIFE, { y: y * LIFE }); };
  const floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.planks, { colour: 0xb08a62 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  const L = [], what = ['write', 'attend', 'chin', 'write', 'attend', 'write', 'write', 'chin', 'attend', 'write', 'attend', 'write'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = (2 - i) * 1.25, z = -j * 1.35; L.push([x0 + x * LIFE, z0 + z * LIFE, 0, 0, 0, { who: (i + j) % 2 ? 'summerSchoolM' : 'summerSchoolF', pose: what[(i * 5 + j * 3) % 12] }]);
    box(wood, 0.65, 0.02, 0.45, x, 0.69, z + 0.28); box(steel, 0.60, 0.10, 0.36, x, 0.62, z + 0.30); for (const e of [-0.29, 0.29]) for (const f of [0.10, 0.46]) box(steel, 0.025, 0.68, 0.025, x + e, 0.34, z + f); box(wood, 0.38, 0.02, 0.38, x, 0.41, z - 0.25); box(wood, 0.38, 0.12, 0.02, x, 0.72, z - 0.46); for (const e of [-0.17, 0.17]) { box(steel, 0.02, 0.40, 0.02, x + e, 0.20, z - 0.08); box(steel, 0.02, 0.78, 0.02, x + e, 0.39, z - 0.45); } box(mat(0xf6f6f2), 0.36, 0.006, 0.257, x, 0.703, z + 0.255); }
  yield; crowd(W, L, { seed: 3, wear: 'class' });
  box(board, 4.2, 1.15, 0.03, 0, 1.55, 3.015); const t = person({ who: 'teacher', pose: 'board', seed: 2 }); t.scale.setScalar(LIFE); W.add(t, x0 + 0.5 * LIFE, z0 + 2.5 * LIFE); acts(W, t, [[a + 8, 'toClass'], [a + 16, 'toBoard']]);
} }];
