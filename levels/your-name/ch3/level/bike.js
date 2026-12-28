// The motorbike: the boy with the shaved head rides, she sits behind him and holds on. It comes past the line, keeps a few beats
// ahead in its own lane, its one lamp on the road before it, and at the end it is away.
//   rides(W, L, b0, b1, { r: -5, ahead: 3.4, H })
import { cub } from 'places/cub.js';
import { smooth, clamp, lerp } from 'models/core.js';
import { LIFE } from 'places/size.js';
import { clearPath } from './vista.js';

export function rides(W, L, b0, b1, { r = -5, ahead = 3.4, size = LIFE, room = 2.2, H = () => 0 } = {}) {
  const o = cub(), sg = Math.sign(r); o.scale.setScalar(size); W.add(o); o.traverse(m => { m.frustumCulled = false; });
  const w = (u) => 3.0 * (1 - smooth(u / 5.5)), place = (b) => b + lerp(-4, ahead, smooth((b - b0) / 7)) + 15 * smooth((6 - b1 + b) / 6) ** 1.5, when = []; for (let b = b0; b <= b1; b += 0.05) when.push([place(b), b - b0]);
  const side = clearPath(W, L, b0 - 6, b1 + 20, { want: (a) => { const i = when.findIndex(q => q[0] >= a); return r + sg * w(i < 0 ? 99 : when[i][1]); }, room, wide: 0.55 * size }), at = (b) => L.bank(b, side(b));
  // (it overtakes far out by the rail, so that it never comes between us and the line)
  W.each((b) => { const on = b > b0 && b < b1; o.visible = on; if (!on) return; const a = place(b), q = at(a), n = at(a + 0.5), m = at(a + 1.0), t0 = Math.atan2(n.x - q.x, n.z - q.z), t1 = Math.atan2(m.x - n.x, m.z - n.z); o.position.set(q.x, H(q.x, q.z) + 0.02, q.z); o.rotation.y = t0; o.userData.lean(clamp((t1 - t0) * 0.9, -0.3, 0.3)); o.userData.roll(b * 7.2 / size); });      // (only the machine leans: its light stays flat on the road, or half of it would sink into the ground)
  return o;
}
