// The last picture: the red cord from her hand to his, over the whole flight of steps. It is one line: it leaves her hand low,
// goes once round in the air in a wide loop, and rises to him; nowhere does its bend change at once (Jerry, 26 Dec).
import * as THREE from 'three';
import { glow, smooth } from 'models/core.js';
import { growing } from 'places/touches.js';
import { TAU, PI } from 'places/land.js';

// a, b: the two hands [x, y, z]; at: the beat it begins; across: the picture's side to side, [x, z]; loop: how wide it goes round; aside: how far the loop stands beside the two; low: how far it hangs
export function tie(W, a, b, at, { width = 0.046, across = [1, 0], loop = 1.3, aside = 1.5, low = 0.9 } = {}) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), R = new THREE.Vector3(across[0], 0, across[1]).normalize(), even = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const on = (t) => { const q = even((t - 0.04) / 0.66) * TAU, w = Math.sin(PI * t); return [A.x + D.x * t + R.x * (loop * Math.sin(q) + aside * w * w), A.y + D.y * t - low * w * (1 - 0.35 * t) + loop * 1.25 * (1 - Math.cos(q)), A.z + D.z * t + R.z * (loop * Math.sin(q) + aside * w * w)]; };
  growing(W, Array.from({ length: 97 }, (_, i) => on(i / 96)), { width, sway: 0.10, name: 'the eight' }, (x) => smooth((x - at) / 5)).userData.hangs = 'between the two';
  // eight beads were lost along the way; every one that was found gives the cord one more light
  const beads = Array.from({ length: 8 }, (_, i) => { const p = on(0.10 + 0.80 * i / 7), g = glow(0xffd9e4, 0.2, 1); g.name = 'bead'; g.material.fog = false; W.add(g, p[0], p[2], { y: p[1] }); g.userData.hangs = 'on the cord'; return g; });
  W.each((x, dt, t) => { const got = W.gems?.list ? W.gems.list.filter(g => g.taken).length : 8; beads.forEach((g, i) => { const k = i < got ? smooth((x - at - 1.4 - i * 0.24) / 0.5) : 0; g.visible = k > 0; if (k > 0) g.scale.setScalar((0.42 + 0.06 * Math.sin(t * 2.4 + i)) * k); }); });
}
