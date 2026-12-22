// Trees for the hills, by the hundred: a crown of a few lumps with light on their tops, two or three hundred triangles each.
// Never nearer than about thirty metres; tiny: a third of that, for those beyond a hundred.
import * as THREE from 'three';
import { Strips, mesh, mat, clamp, setWind } from 'models/core.js';
import { rng, TAU } from './land.js';

const lump = (R, seed, fine = 1, flat = 0.85) => { const G = new THREE.IcosahedronGeometry(1, fine), p = G.attributes.position, r = rng(seed), a = r() * 9, b = r() * 9; G.setAttribute('normal', p.clone()); for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = R * (1 + 0.15 * Math.sin(x * 6 + a) * Math.sin(y * 6 + b) + 0.1 * Math.sin(z * 9 + x * 7 + a)); p.setXYZ(j, x * k, y * k * flat, z * k); } return G; };
const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
export function farTree(seed = 1, { hue = 0.27, sat = 0.42, light = 0.36, tiny = false } = {}) {
  const r = rng(seed * 77), S = new Strips(), c = new THREE.Color(); S.add(new THREE.CylinderGeometry(0.16, 0.34, 3.6, 5, 1, true), 0x7a5f50, M4(0, 1.8, 0));
  for (let i = 0; i < (tiny ? 3 : 6); i++) { const a = i * 2.4 + r(), q = i ? 1.5 + r() * 0.6 : 0, R = (i ? 1.4 + r() * 0.6 : 2.2) * (tiny ? 1.18 : 1), y = 4.6 + (i ? (i % 3) * 0.75 - 0.3 : 1.2); S.add(lump(R, seed * 9 + i, i || tiny ? 1 : 2), c.setHSL(hue + (r() - 0.5) * 0.05, sat, light + r() * 0.06).getHex(), M4(Math.cos(a) * q, y, Math.sin(a) * q), (x, Y, z) => 0.62 + 0.5 * clamp(Y / R + 0.45) + 0.2 * Math.sin(x * 9 + i) * Math.sin(z * 8 + Y * 7)); }
  const o = mesh(S.geo(), mat(0xffffff, { vc: 1, r: 0.95 }), 0, 0, 0, false), g = new THREE.Group(); g.add(o); g.name = 'far wood'; return g;
}
export function farFir(seed = 1, { hue = 0.38, sat = 0.34, light = 0.27, tiny = false } = {}) {
  const r = rng(seed * 55), S = new Strips(), c = new THREE.Color(), H = 8.4; S.add(new THREE.CylinderGeometry(0.12, 0.26, 2, 5, 1, true), 0x6a5348, M4(0, 1, 0)); const n = tiny ? 4 : 6;
  for (let i = 0; i < n; i++) { const t = i / n, R = 1.95 * (1 - t) + 0.32, h = (2.3 - t * 0.7) * (tiny ? 1.4 : 1), G = new THREE.ConeGeometry(R, h, tiny ? 8 : 10, tiny ? 1 : 2, true), p = G.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j); if (y < 0) { const a = Math.atan2(p.getZ(j), p.getX(j)), k = 1 + 0.16 * Math.sin(a * 5 + i * 2 + seed) ; p.setX(j, p.getX(j) * k); p.setZ(j, p.getZ(j) * k); p.setY(j, y - 0.12 * Math.sin(a * 5 + i)); } } G.computeVertexNormals(); S.add(G, c.setHSL(hue + (r() - 0.5) * 0.03, sat, light + t * 0.06).getHex(), M4(0, 1.9 + t * (H - 2.6), 0), (x, y, z) => 0.55 + 0.5 * clamp(Math.hypot(x, z) / R) + 0.1 * Math.sin(x * 9 + z * 7)); }
  const o = mesh(S.geo(), mat(0xffffff, { vc: 1, r: 0.95 }), 0, 0, 0, false), g = new THREE.Group(); g.add(o); g.name = 'far wood'; return g;
}
