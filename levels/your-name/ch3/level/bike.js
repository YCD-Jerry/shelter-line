// The motorbike: the boy with the shaved head rides, she sits behind him and holds on. It comes past the line, keeps a few beats
// ahead in its own lane, its one lamp on the road before it, and at the end it is away.
//   rides(W, L, b0, b1, { r: -5, ahead: 3.4, H })
import { cub } from 'places/cub.js';
import { smooth, clamp, lerp } from 'models/core.js';

export function rides(W, L, b0, b1, { r = -5, ahead = 3.4, size = 2.0, room = 2.2, H = () => 0 } = {}) {
  const o = cub(), sg = Math.sign(r); o.scale.setScalar(size); W.add(o); o.traverse(m => { m.frustumCulled = false; });
  const out = (b) => { let a = Math.abs(r), q = L.bank(b, r); while (a < 12 && W.gap(q.x, q.z) < room) { a += 0.2; q = L.bank(b, sg * a); } return a; }, A = b0 - 6, N = Math.ceil((b1 + 24 - A) * 2), T = Array.from({ length: N + 1 }, (_, i) => out(A + i / 2)), wide = T.map((_, i) => { let m = 0; for (let d = -3; d <= 3; d++) m = Math.max(m, T[clamp(i + d, 0, N)]); return m; }), R = Array.from({ length: N + 1 }, (_, i) => { let v = 0; for (let d = -5; d <= 5; d++) v += wide[clamp(i + d, 0, N)]; return sg * v / 11; });
  const side = (b) => { const t = clamp((b - A) * 2, 0, N - 1e-3), i = Math.floor(t); return lerp(R[i], R[i + 1], t - i); }, at = (b, wide = 0) => L.bank(b, side(b) + sg * wide);
  // (it overtakes far out by the rail, so that it never comes between us and the line)
  W.each((b) => { const on = b > b0 && b < b1; o.visible = on; if (!on) return; const u = b - b0, v = b1 - b, a = b + lerp(-4, ahead, smooth(u / 7)) + 15 * smooth((6 - v) / 6) ** 1.5, w = (d) => 3.0 * (1 - smooth((u + d) / 5.5)), q = at(a, w(0)), n = at(a + 0.5, w(0.4)), m = at(a + 1.0, w(0.8)), t0 = Math.atan2(n.x - q.x, n.z - q.z), t1 = Math.atan2(m.x - n.x, m.z - n.z); o.position.set(q.x, H(q.x, q.z) + 0.02, q.z); o.rotation.set(0, t0, clamp((t0 - t1) * 0.9, -0.3, 0.3), 'YXZ'); o.userData.roll(b * 7.2 / size); });
  return o;
}
