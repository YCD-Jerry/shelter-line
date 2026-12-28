// Trees with a body, for where one looks down on them, or stands close by (woods.js paints its trees on cards that turn to the
// camera: from above those lie there like scales). A leaning stem, a few boughs, the leaves in layers with gaps between them.
//
//   leafy({ seed, height = 7, wide = 1, far = false, colours, bark, sway })      far: a third of the leaves, for a whole wood of them
//   W.many(leafy({ seed: 2, height: 9, far: true, colours: NIGHT }), spots, { shadow: false })
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import * as M from 'models/plants.js';
import { crown, thrift } from 'models/crown.js';
import { rng, TAU } from './land.js';
import { limb } from './shintai.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const DAY = [0x55703a, 0x456035, 0x688444, 0x82964c], NIGHT = [0x467c4e, 0x336440, 0x5e9058, 0x88ad6c];
export function leafy({ seed = 1, height = 7, wide = 1, far = false, colours = DAY, bark = 0x8a7a6a, sway = 0.06 } = {}) {
  const T = once(`leafy ${seed} ${far}`, () => { const r = rng(seed * 97), A = new M.Acc(), L = [], lean = r() * TAU, top = V(Math.cos(lean) * 0.5, 2.6, Math.sin(lean) * 0.5);
    limb(A, [V(0, -0.3, 0), V(Math.cos(lean) * 0.1, 1.2, Math.sin(lean) * 0.1), top], (t) => 0.24 * (1 - 0.35 * t) + 0.14 * Math.exp(-t * 9), { n: far ? 5 : 9, per: far ? 3 : 4, rib: 0.10, u: 2 });
    for (let i = 0; i < 17; i++) { const h = i / 16, a = i * 2.4 + r() * 0.6, q = 2.35 * Math.sqrt(Math.max(0.05, 1 - Math.pow(h * 1.25 - 0.42, 2) * 1.15)) * (0.62 + 0.38 * r()), e = V(top.x * 1.2 + Math.cos(a) * q, 3.1 + h * 3.6, top.z * 1.2 + Math.sin(a) * q); L.push([e.x, e.y, e.z, (0.86 + 0.42 * r()) * (1 - 0.25 * h)]);
      if (i % 2 === 0 && !far) limb(A, [top.clone().add(V(0, -0.3 + h, 0)), top.clone().lerp(e, 0.5).add(V(0, 0.25, 0)), e], (t) => 0.11 * (1 - 0.8 * t), { n: 5, per: 3, rib: 0, u: 1 }); }
    limb(A, [top, top.clone().add(V(0.1, 1.6, 0)), V(top.x * 1.2, 6.2, top.z * 1.2)], (t) => 0.17 * (1 - 0.8 * t), { n: far ? 3 : 6, per: 3, rib: 0, u: 1 });
    return { wood: A.geo(), ...crown(L, { seed, leaf: far ? 0.8 : 0.5, light: far, span: [2.6, 2.4, 2.6], mid: () => [top.x, 3.6, top.z] }) }; });
  const g = new THREE.Group(), l = thrift(mesh(T.geo, M.leafMat(colours, 'fine', { seed: 5, wind: [sway, 1.6], near: true })), T.shade), k = height / 7; l.name = 'crown'; g.add(mesh(T.wood, M.barkMat(bark)), l); for (const o of g.children) o.scale.set(k * wide, k, k * wide); g.name = 'tree'; return g;
}
