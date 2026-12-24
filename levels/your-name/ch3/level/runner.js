// She runs: from behind us, past the line, and away up the road, faster than anybody. Four drawings of a run, two steps a beat.
//   runs(W, L, b0, b1, { r, back, gain, H })    beside the way at about r metres, round whatever stands there, from `back` beats behind to `gain` ahead
import { mitsuha } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { clearPath } from './vista.js';

export function runs(W, L, b0, b1, { r = -8, back = -5, gain = 16, H = () => 0, size = LIFE, look = 'night', name = 'she runs', room = 1.9, most = 9, not = [], o = mitsuha({ look, pose: 'run' }) } = {}) {
  o.scale.setScalar(size); o.name = name; const p = L.bank(b0, r); W.add(o, p.x, p.z); o.frustumCulled = false;
  const way = (s) => clearPath(W, L, b0 + back - 1, b1 + gain + 2, { want: () => s * r, room, wide: 0.42 * size }), one = way(1), at = (f) => (b) => { const u = (b - b0) / (b1 - b0), v = b + back + (gain - back) * u; return u > 0 && u < 1 ? L.bank(v, f(v)) : null; },
    meets = (f) => { for (let b = b0; b < b1; b += 0.1) { const q = at(f)(b); if (q && not.some(o => { const p = o.userData.where(b); return p && Math.hypot(p.x - q.x, p.z - q.z) < 0.75 * size; })) return true; } return false; };
  // (no room on this side, or somebody else there at the same time: the other side; nor there: nobody)
  let two = null; const ok = (f) => f.tight <= 0.3 && !meets(f); if (!ok(one)) two = way(-1); const out = !two ? one : ok(two) ? two : !meets(one) && (meets(two) || one.tight <= two.tight) ? one : two, clash = not.length > 0 && meets(out);
  o.userData.tight = +out.tight.toFixed(2); if (clash || out.tight > most) { W.root.remove(o); W.clips.delete(o); return null; }
  o.userData.where = at(out); W.each((b) => { const u = (b - b0) / (b1 - b0), on = u > 0 && u < 1; o.visible = on; if (!on) return; const at = b + back + (gain - back) * u, q = L.bank(at, out(at)), n = L.bank(at + 0.4, out(at + 0.4)); o.position.set(q.x, H(q.x, q.z), q.z); o.rotation.y = Math.atan2(n.x - q.x, n.z - q.z); o.userData.step?.(b * 4); });
  return o;
}
