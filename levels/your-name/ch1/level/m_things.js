// What lies about in her room on a school morning: the bag, the uniform on its hanger, comb and red cord on a low box.
import { Kit, craft, box, lathe, tube, CLOTH, WOOD, PAINT, METAL } from 'models/core.js';
import * as THREE from 'three';

// a school bag: a soft box, its flap over the front, two handles, a small bell on a red cord
export function schoolBag() {
  const k = new Kit(3), NAVY = 0x2c3350, DEEP = 0x222842, TAN = 0x8a5a38;
  k.add(box(1.9, 1.25, 0.62, 0.14), NAVY, CLOTH, 0, 0.66, 0); k.add(box(1.94, 0.74, 0.12, 0.06), DEEP, CLOTH, 0, 0.92, 0.32); k.add(box(1.96, 0.12, 0.7, 0.05), DEEP, CLOTH, 0, 1.28, 0);
  for (const s of [-1, 1]) { k.add(box(0.13, 0.95, 0.05, 0.02), TAN, WOOD, s * 0.5, 0.80, 0.40); k.add(box(0.2, 0.15, 0.05, 0.02), 0xd8b060, METAL, s * 0.5, 0.52, 0.42); k.add(tube([[-0.5, 1.2, s * 0.18], [-0.44, 1.62, s * 0.2], [0, 1.78, s * 0.22], [0.44, 1.62, s * 0.2], [0.5, 1.2, s * 0.18]], 0.05, 20, 8), TAN, WOOD); }
  k.add(tube([[0.86, 1.2, 0.34], [0.98, 1.0, 0.42], [0.96, 0.74, 0.46]], 0.03, 10, 6), 0xd8301e, CLOTH); k.add(new THREE.SphereGeometry(0.1, 14, 10), 0xe0b050, METAL, 0.96, 0.66, 0.46); const o = craft(k.geo(0.14, 0.6)); o.name = 'school bag'; return o;
}
// the summer uniform on a hanger, on a low stand: white shirt, red bow, dark pleated skirt
export function uniform() {
  const k = new Kit(5), post = 0x7a563b, W1 = 0xf6f4ee; for (const s of [-1, 1]) { k.add(box(0.12, 4.1, 0.12, 0.02), post, WOOD, s * 1.35, 2.05, 0); k.add(box(0.16, 0.14, 1.1, 0.03), post, WOOD, s * 1.35, 0.08, 0); } k.add(box(3.0, 0.12, 0.12, 0.02), post, WOOD, 0, 4.0, 0); k.add(tube([[0, 3.98, 0], [0.09, 3.9, 0], [0, 3.8, 0], [0, 3.7, 0]], 0.022, 10, 6), 0xb8b8c0, METAL);
  const flat = (rows, col) => { const g = new THREE.BufferGeometry(), P = [], I = [], n = 28; rows.forEach(([y, w, d, pl]) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, f = 1 + (pl || 0) * (i % 2 ? 1 : -1); P.push(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * w * f, y, Math.sin(a) * d * f); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); k.add(g, col, CLOTH, 0, 0, 0); };
  flat([[3.74, 0.18, 0.12], [3.66, 0.42, 0.17], [3.52, 0.68, 0.2], [3.2, 0.64, 0.22], [2.7, 0.60, 0.23], [2.28, 0.64, 0.25], [2.26, 0.3, 0.1]], W1); for (const s of [-1, 1]) { k.add(box(0.44, 0.62, 0.3, 0.1), W1, CLOTH, s * 0.82, 3.24, 0, { rz: s * 0.42 }); k.add(box(0.3, 0.09, 0.08, 0.03), W1, CLOTH, s * 0.15, 3.66, 0.17, { rz: -s * 0.5 }); k.add(box(0.2, 0.13, 0.07, 0.03), 0xd8301e, CLOTH, s * 0.12, 3.46, 0.23, { rz: s * 0.25 }); k.add(box(0.07, 0.3, 0.04, 0.01), 0xd8301e, CLOTH, s * 0.06, 3.28, 0.25, { rz: s * 0.18 }); }
  flat([[2.36, 0.46, 0.2], [2.24, 0.48, 0.21], [1.9, 0.62, 0.27, 0.03], [1.5, 0.74, 0.33, 0.05], [1.1, 0.84, 0.38, 0.06]], 0x2c3148); const o = craft(k.geo(0.12, 0.5)); o.name = 'school uniform'; return o;
}
// a low lacquer box: comb, a small round mirror on its stand, the cord she ties her hair with
export function comb() {
  const k = new Kit(7); k.add(box(1.7, 0.7, 1.0, 0.05), 0x7c2a22, PAINT, 0, 0.35, 0); k.add(box(1.76, 0.08, 1.06, 0.03), 0x5c1c18, PAINT, 0, 0.72, 0); for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.05, 10, 8), 0xe0b050, METAL, s * 0.35, 0.38, 0.53);
  k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 30).rotateX(Math.PI / 2 - 0.2), 0x6a4430, WOOD, -0.35, 1.24, -0.18); k.add(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 30).rotateX(Math.PI / 2 - 0.2), 0xcfe2f0, METAL, -0.35, 1.25, -0.165); k.add(box(0.5, 0.06, 0.34, 0.02), 0x6a4430, WOOD, -0.35, 0.80, -0.1);
  k.add(box(0.62, 0.05, 0.13, 0.02), 0xd9a868, WOOD, 0.42, 0.80, 0.16, { ry: 0.4 }); for (let i = 0; i < 9; i++) k.add(box(0.022, 0.035, 0.16, 0), 0xd9a868, WOOD, 0.42 + (i - 4) * 0.062 + 0.05, 0.795, 0.27 - (i - 4) * 0.026, { ry: 0.4 });
  k.add(tube([[0.7, 0.79, -0.2], [0.45, 0.80, -0.32], [0.2, 0.80, -0.2], [0.4, 0.80, -0.06], [0.72, 0.80, -0.1], [0.9, 0.76, 0.2], [0.94, 0.4, 0.4], [0.9, 0.06, 0.6], [1.1, 0.04, 0.9]], 0.035, 40, 6), 0xd8301e, CLOTH); const o = craft(k.geo(0.12, 0.6)); o.name = 'comb and mirror'; return o;
}
