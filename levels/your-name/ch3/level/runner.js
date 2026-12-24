// She runs: from behind us, past the line, and away up the road, faster than anybody. Four drawings of a run, two steps a beat.
//   runs(W, L, b0, b1, { r, back, gain, H })    beside the way at r metres (over it nobody runs), from `back` beats behind to `gain` ahead
import { mitsuha } from 'places/duo.js';
import { smooth } from 'places/land.js';

export function runs(W, L, b0, b1, { r = -8, back = -5, gain = 16, H = () => 0, size = 2.15, look = 'night', name = 'she runs', room = 1.9, o = mitsuha({ look, pose: 'run' }) } = {}) {
  o.scale.setScalar(size); o.name = name; const p = L.bank(b0, r); W.add(o, p.x, p.z); o.frustumCulled = false;
  const at = (b) => { const s = Math.sign(r); let a = Math.abs(r), q = L.bank(b, r); while (a < 16 && W.gap(q.x, q.z) < room) { a += 0.25; q = L.bank(b, s * a); } return a; }, T = [], A = b0 + back - 1, N = Math.ceil((b1 + gain + 2 - A) * 2); for (let i = 0; i <= N; i++) T.push(at(A + i / 2));
  const wide = T.map((_, i) => { let m = 0; for (let d = -2; d <= 2; d++) m = Math.max(m, T[Math.min(N, Math.max(0, i + d))]); return m; }), out = (b) => { let v = 0; for (let d = -3; d <= 3; d++) v += wide[Math.min(N, Math.max(0, Math.round((b - A) * 2) + d))]; return Math.sign(r) * v / 7; };
  W.each((b) => { const u = (b - b0) / (b1 - b0), on = u > 0 && u < 1; o.visible = on; if (!on) return; const at = b + back + (gain - back) * u, q = L.bank(at, out(at)), n = L.bank(at + 0.4, out(at + 0.4)); o.position.set(q.x, H(q.x, q.z), q.z); o.rotation.y = Math.atan2(n.x - q.x, n.z - q.z); o.userData.step?.(b * 4); });
  return o;
}
