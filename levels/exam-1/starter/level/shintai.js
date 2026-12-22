// The thing in the middle of the bowl: a great split rock with an old tree standing on it, its roots down the stone, and a
// straw rope round it. The same one stands beside the way by day and far below at dusk.
import * as THREE from 'three';
import { Kit, craft, tube, WOOD, CLOTH, mesh, rng } from 'models/core.js';
import { makeTree } from 'models/plants.js';
import { makeBoulder } from 'models/rocks.js';

export function shintai({ seed = 1, mouth = false } = {}) {
  const g = new THREE.Group(), r = rng(seed * 17); g.name = 'rock with the tree';
  const lump = (s, x, y, z, ry, sy = 1) => { const b = makeBoulder({ size: s, lies: 'moss', seed: 1 + Math.floor(r() * 5) }); b.position.set(x, y, z); b.rotation.y = ry; b.scale.y *= sy; g.add(b); return b; };
  lump(4.4, 0, -0.6, 0, 0.4, 1.35); lump(3.0, 5.6, -0.5, 1.6, 2.0, 1.1); lump(2.7, -5.0, -0.4, 2.0, 1.1, 1.2); lump(2.2, 2.4, -0.4, 5.6, 4, 1); lump(1.5, -3.4, -0.3, 6.2, 5, 1); lump(1.1, 7.6, -0.2, 6, 2, 1);
  const t = makeTree({ seed: 2, height: 11.5, style: 'round' }); t.position.set(-0.4, 5.4, -0.4); g.add(t);
  const k = new Kit(seed); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * 0.4, R = 3.4 + r() * 1.6, q = (d, h) => [-0.4 + Math.cos(a + d * 0.35) * R * d, h, -0.4 + Math.sin(a + d * 0.35) * R * d]; k.add(tube([[-0.4, 7.2, -0.4], q(0.25, 6.7), q(0.6, 5.9), q(0.95, 4.2), q(1.15, 2.4)], 0.17 + r() * 0.12, 12, 6), 0x6d5648, WOOD); }
  g.add(craft(k.geo(0)));
  return g;
}
