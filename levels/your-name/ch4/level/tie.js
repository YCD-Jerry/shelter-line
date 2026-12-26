// The last picture: the red cord from her hand to his, lying in the air between them as an eight, the low sun behind it. The same
// knot as in places/touches.js, but it runs from hand to hand and stands across the picture as it is seen from the side.
import * as THREE from 'three';
import { glow, smooth } from 'models/core.js';
import { growing } from 'places/touches.js';
import { TAU, PI } from 'places/land.js';

// a, b: the two hands [x, y, z]; at: the beat it begins
export function tie(W, a, b, at, { size = null, up = 0.5, width = 0.085, across = null } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), l = D.length(), R = across ? new THREE.Vector3(across[0], 0, across[1]).normalize() : new THREE.Vector3(D.x, 0, D.z).normalize(), F = new THREE.Vector3(R.z, 0, -R.x), C = A.clone().lerp(B, 0.5), s = size ?? l * 0.30; C.y += up;
  const P = (r, u, f) => [C.x + R.x * r + F.x * f, C.y + u + (across ? 0 : D.y / l * r * 0.8), C.z + R.z * r + F.z * f], on = (t) => P(s * Math.sin(t), s * (0.42 * Math.sin(2 * t) + 0.05 * Math.sin(t)), 0.30 * Math.cos(t));
  // out of her hand it hangs a little, goes round both loops, and hangs again into his
  const pts = [a, [A.x + D.x * 0.10, A.y + D.y * 0.10 - 0.42, A.z + D.z * 0.10]]; for (let i = 0; i <= 72; i++) pts.push(on(-0.62 * PI + i / 72 * TAU * 1.12)); pts.push([A.x + D.x * 0.90, A.y + D.y * 0.90 - 0.42, A.z + D.z * 0.90], b);
  growing(W, pts, { width, sway: 0.05, name: 'the eight' }, (x) => smooth((x - at) / 4)).userData.hangs = 'between the two';
  // eight beads were lost along the way; every one that was found gives the cord one more light
  const beads = Array.from({ length: 8 }, (_, i) => { const p = on((i + 0.5) / 8 * TAU), g = glow(0xffd9e4, 0.6, 1); g.name = 'bead'; g.material.fog = false; W.add(g, p[0], p[2], { y: p[1] }); g.userData.hangs = 'on the cord'; return g; });
  W.each((x, dt, t) => { const got = W.gems?.list ? W.gems.list.filter(g => g.taken).length : 8; beads.forEach((g, i) => { const k = i < got ? smooth((x - at - 1.4 - i * 0.24) / 0.5) : 0; g.visible = k > 0; if (k > 0) g.scale.setScalar((0.9 + 0.15 * Math.sin(t * 2.4 + i)) * k); }); });
}
