// Someone in the front of the picture. You say where they stand in it, not where in the world: at beat b the feet are so far down
// the picture and so far across it. How big they are is not yours to say: as big as everybody else (size.js). Somebody shall
// be bigger in the picture? Feet lower down (they stand nearer), or a view that is lower and nearer at that beat (level.js VIEWS).
//
//   const her = mitsuha({ look: 'uniform', pose: 'back' });
//   stand(W, her, { b: 74, x: 0.8, foot: 0.96, face: 'away' })
//   x      0 the left edge, 1 the right      foot   0 the top, 1 the bottom; over 1 cuts the legs off below
//   face   'away' looks where the camera looks, 'left' / 'right' to that side of the picture, 'here' at the camera, or degrees from 'away'
//   ground (x, z) => height, where it isn't 0      size   only in a place that is built big as a whole
// Whoever would stand in the way is moved further out; no room at all is an error in the console. userData.stands.head says how
// far down the picture the head came out.
import { poseAt, focusAt } from '../engine/camera.js';
import { LIFE } from './size.js';

export function stand(W, o, { b, x = 0.8, foot = 0.95, face = 'away', ground = () => 0, y = 0, size = LIFE } = {}) {
  const c = poseAt(focusAt(b, false), y, b, false), [px, py, pz] = c.p, d = [c.t[0] - px, c.t[1] - py, c.t[2] - pz], l = Math.hypot(...d), f = d.map(v => v / l);
  const h = Math.hypot(f[0], f[2]), r = [-f[2] / h, 0, f[0] / h], u = [-f[1] * f[0] / h, h, -f[1] * f[2] / h], T = Math.tan(c.fov * Math.PI / 360), A = 16 / 9;
  const ray = (sx, sy) => [0, 1, 2].map(i => f[i] + r[i] * (2 * sx - 1) * T * A + u[i] * (1 - 2 * sy) * T);
  // in the way there? further out then, a little at a time
  let g, X, Z, gap; const x0 = x, find = () => { const a = ray(x, foot); g = y; for (let i = 0; i < 8; i++) { const k = (g - py) / a[1]; X = px + a[0] * k; Z = pz + a[2] * k; g = ground(X, Z); } gap = W.gap(X, Z); return gap >= 1.0 + 0.34 * size; };
  while (!find() && x > -0.1 && x < 1.1) x += x0 < 0.5 ? -0.01 : 0.01;
  if (x <= -0.1 || x >= 1.1) console.error(`stand: no room beside the way at beat ${b}, x ${x0}: another beat or the other side`);
  const way = typeof face === 'number' ? face * Math.PI / 180 : { away: 0, left: Math.PI / 2, right: -Math.PI / 2, here: Math.PI }[face];
  o.scale.setScalar(size); W.add(o, X, Z, { y: g, ry: Math.atan2(f[0], f[2]) + way }); o.userData.stands = { b, x, foot, head: seen(b, X, g + 1.68 * size, Z)[1], gap }; return o;
}

// where a place in the world stands in the picture of beat b: [x, y] as above, for a wide screen (tall: a phone held upright)
export function seen(b, X, Y, Z, tall = false) {
  const c = poseAt(focusAt(b, tall), 0, b, tall), d = [c.t[0] - c.p[0], c.t[1] - c.p[1], c.t[2] - c.p[2]], l = Math.hypot(...d), f = d.map(v => v / l), h = Math.hypot(f[0], f[2]), T = Math.tan(c.fov * Math.PI / 360);
  const q = [X - c.p[0], Y - c.p[1], Z - c.p[2]], z = q[0] * f[0] + q[1] * f[1] + q[2] * f[2]; return [0.5 + (q[0] * -f[2] + q[2] * f[0]) / h / z / T / (tall ? 0.924 : 32 / 9), 0.5 - (-q[0] * f[1] * f[0] / h + q[1] * h - q[2] * f[1] * f[2] / h) / z / T / 2, z];
}
