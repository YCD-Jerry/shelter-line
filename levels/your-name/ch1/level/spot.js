// Where in the world a spot of the picture lies: at beat b, x across (0 left, 1 right) and foot down (1: the lower edge), on a wide
// screen or on a phone held upright. stand.js does this for the wide one only; here the two may differ, because a tall
// picture shows a third of the width. gap(x, z): how far the way is; whoever would stand in it moves further out.
import { poseAt, focusAt } from 'engine/camera.js';

export function spot({ b, x = 0.8, foot = 0.95 }, portrait, { ground = () => 0, gap = () => 9, keep = 1.7 } = {}) {
  const c = poseAt(focusAt(b, portrait), 0, b, portrait), [px, py, pz] = c.p, d = [c.t[0] - px, c.t[1] - py, c.t[2] - pz], l = Math.hypot(...d), f = d.map(v => v / l);
  const h = Math.hypot(f[0], f[2]), r = [-f[2] / h, 0, f[0] / h], u = [-f[1] * f[0] / h, h, -f[1] * f[2] / h], T = Math.tan(c.fov * Math.PI / 360), A = portrait ? 0.462 : 16 / 9;
  let X, Z, y, room, at = x; const find = () => { const q = [0, 1, 2].map(i => f[i] + r[i] * (2 * at - 1) * T * A + u[i] * (1 - 2 * foot) * T); y = 0; for (let i = 0; i < 8; i++) { const k = (y - py) / q[1]; X = px + q[0] * k; Z = pz + q[2] * k; y = ground(X, Z); } room = gap(X, Z); return room >= keep; };
  while (!find() && at > -0.3 && at < 1.3) at += x < 0.5 ? -0.01 : 0.01;
  return { x: X, y, z: Z, at, room, away: Math.atan2(f[0], f[2]) };
}
