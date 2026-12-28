// Grass that lies on the slope. A patch of lawn is flat: on a hillside one half of it is in the ground, and what is left stands in
// rows, like steps. Every patch is sheared to the ground under it, the blades still upright.
//   const n = W.root.children.length; ... yield* forest(W, ...); lean(W.root.children.slice(n), S.H);
//   the lawns (land.js grass()) in the list; H(x, z) the height of the ground, by the world's x and z
import * as THREE from 'three';
export function lean(list, H, { name = /lawn/, d = 1.1 } = {}) {
  const m = new THREE.Matrix4(), p = new THREE.Vector3(); let n = 0;
  for (const g of list) { g.updateMatrixWorld(true); g.traverse(o => { if (!o.isInstancedMesh || !name.test(o.name) || o.userData.leans) return; o.userData.leans = true;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); const e = m.elements, x = (H(p.x + d, p.z) - H(p.x - d, p.z)) / (2 * d), z = (H(p.x, p.z + d) - H(p.x, p.z - d)) / (2 * d); e[1] = x * e[0] + z * e[2]; e[9] = x * e[8] + z * e[10]; o.setMatrixAt(i, m); n++; }
    o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); }); }
  return n;
}
