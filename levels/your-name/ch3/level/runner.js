// She runs: from behind us, past the line, and away up the road, faster than anybody. Her feet go by the ground she has covered.
//   runs(W, L, b0, b1, { r, back, gain, H, stay, end })    beside the way at about r metres, round whatever stands there, from `back` beats behind to `gain` ahead. stay: on this side of it and no other (she stood there)
//                                                      end: { x, z, from }: from this beat of the way on she makes for that spot and is there at b1
//   road: so many metres of tarmac lie beyond the stones (`out` of tarmac() in vista.js): she keeps to it wherever the road swings, instead of cutting the corners over the grass. r counts from the middle of the road then (folkroad.js, roadside)
import { mitsuha } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { roadside, EDGE } from 'places/folkroad.js';
import { clearPath, clamp, lerp } from './vista.js';

// how many metres somebody has covered since b0 who is at where(b): { x, z }
export function covered(where, b0, b1) {
  const n = Math.ceil((b1 - b0) * 8), D = [0]; for (let i = 1, p = where(b0); i <= n + 1; i++) { const q = where(b0 + i / 8); D.push(D[i - 1] + Math.hypot(q.x - p.x, q.z - p.z)); p = q; }
  return (b) => { const x = (b - b0) * 8, i = Math.max(0, Math.min(n, Math.floor(x))); return D[i] + (D[i + 1] - D[i]) * (x - i); };
}
export function runs(W, L, b0, b1, { r = -8, back = -5, gain = 16, H = () => 0, size = LIFE, look = 'night', name = 'she runs', room = 1.9, most = 9, stay = false, end = null, not = [], road = 0, o = mitsuha({ look, pose: 'run' }) } = {}) {
  if (road) L = roadside(b0 + back - 2, b1 + gain + 3);
  o.scale.setScalar(size); o.name = name; const p = L.bank(b0, r); W.add(o, p.x, p.z); o.frustumCulled = false;
  const way = (s) => clearPath(W, L, b0 + back - 1, b1 + gain + 2, { want: () => s * r, room, wide: 0.42 * size, fine: true, H, upTo: road ? EDGE + road : 99, when: (v) => b0 + (v - b0 - back) / (1 + (gain - back) / (b1 - b0)) }), one = way(1), spot = (f, v) => { const q = L.bank(v, f(v)); if (!end || v < end.from) return q; const k = clamp((v - end.from) / (b1 + gain - end.from)) ** 2; return { x: lerp(q.x, end.x, k), z: lerp(q.z, end.z, k) }; },
    at = (f) => (b) => { const u = (b - b0) / (b1 - b0), v = b + back + (gain - back) * u; return u > 0 && u < 1 ? spot(f, v) : null; },
    meets = (f) => { for (let b = b0; b < b1; b += 0.1) { const q = at(f)(b); if (q && not.some(o => { const p = o.userData.where(b); return p && Math.hypot(p.x - q.x, p.z - q.z) < 0.75 * size; })) return true; } return false; };
  // (little room on this side, or somebody else there at the same time: whichever side is better, and does not cross the line's way for nothing; nobody, if both are taken)
  let two = null; const ok = (f) => f.tight <= 0.3 && !meets(f); if (!stay && !ok(one)) two = way(-1); const out = !two || (!meets(one) && (meets(two) || one.cost <= two.cost)) ? one : two, clash = not.length > 0 && meets(out);
  o.userData.tight = +out.tight.toFixed(2); if (clash || out.tight > most) { W.root.remove(o); W.clips.delete(o); return null; }
  const far = o.userData.ran && covered((b) => { const v = b + back + (gain - back) * (b - b0) / (b1 - b0); return spot(out, v); }, b0, b1), run = (b) => far ? o.userData.ran(far(b)) : o.userData.step?.(b * 4);
  o.userData.where = at(out); W.each((b) => { const u = (b - b0) / (b1 - b0), on = u > 0 && u < 1; o.visible = on; if (!on) return; const at = b + back + (gain - back) * u, q = spot(out, at), n = spot(out, at + 0.4); o.position.set(q.x, H(q.x, q.z), q.z); o.rotation.y = Math.atan2(n.x - q.x, n.z - q.z); run(b); });
  return o;
}
