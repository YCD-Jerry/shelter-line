// Someone in the front of the picture. You say what the picture shall look like, not where in the world: at beat b the head
// is so far down the picture, the feet so far, and the figure stands so far across it. The place and the size follow from the
// camera of that beat, so it always comes out as meant, and it stays so when the view is changed.
//
//   const her = mitsuha({ look: 'uniform', pose: 'back' });
//   stand(W, her, { b: 74, x: 0.8, head: 0.2, foot: 0.96, face: 'away' })
//   x      0 the left edge, 1 the right      head, foot   0 the top, 1 the bottom; foot over 1 cuts the legs off below (1.3: to the knees)
//   face   'away' looks where the camera looks, 'left' / 'right' to that side of the picture, 'here' at the camera, or degrees from 'away'
//   tall   how tall the model is as built (metres); ground (x, z) => height, where it isn't 0
// For the head to stand before the sky the view needs sky 0.4 or more at that beat (camera.js): then the size comes out near
// that of the other people. Whoever would stand in the way is moved further out;
// no room at all, or a giant, is an error in the console.
import { poseAt, focusAt } from '../engine/camera.js';

export function stand(W, o, { b, x = 0.8, head = 0.2, foot = 0.95, face = 'away', tall = 1.68, ground = () => 0, y = 0 } = {}) {
  const c = poseAt(focusAt(b, false), y, b, false), [px, py, pz] = c.p, d = [c.t[0] - px, c.t[1] - py, c.t[2] - pz], l = Math.hypot(...d), f = d.map(v => v / l);
  const h = Math.hypot(f[0], f[2]), r = [-f[2] / h, 0, f[0] / h], u = [-f[1] * f[0] / h, h, -f[1] * f[2] / h], T = Math.tan(c.fov * Math.PI / 360), A = 16 / 9;
  const ray = (sx, sy) => [0, 1, 2].map(i => f[i] + r[i] * (2 * sx - 1) * T * A + u[i] * (1 - 2 * sy) * T);
  // in the way there? further out then, a little at a time
  let g, X, Z, s, gap; const x0 = x, find = () => { const a = ray(x, foot); g = y; for (let i = 0; i < 8; i++) { const k = (g - py) / a[1]; X = px + a[0] * k; Z = pz + a[2] * k; g = ground(X, Z); }
    const far = (X - px) * f[0] + (Z - pz) * f[2], q = ray(x, head), k = far / (q[0] * f[0] + q[2] * f[2]); s = (py + q[1] * k - g) / tall; gap = W.gap(X, Z); return gap >= 1.0 + 0.34 * s; };      // (the head: up the same column, as far out as the feet are)
  while (!find() && x > -0.1 && x < 1.1) x += x0 < 0.5 ? -0.01 : 0.01;
  if (x <= -0.1 || x >= 1.1) console.error(`stand: no room beside the way at beat ${b}, x ${x0}: another beat or the other side`); if (!(s > 0) || s > 5.5) console.error(`stand: at beat ${b} someone comes out ${s.toFixed(1)} times life size: more sky in the view`);
  const way = typeof face === 'number' ? face * Math.PI / 180 : { away: 0, left: Math.PI / 2, right: -Math.PI / 2, here: Math.PI }[face];
  o.scale.setScalar(s); W.add(o, X, Z, { y: g, ry: Math.atan2(f[0], f[2]) + way }); o.userData.stands = { b, x, s, gap }; return o;
}

// where a place in the world stands in the picture of beat b: [x, y] as above, for a wide screen (tall: a phone held upright)
export function seen(b, X, Y, Z, tall = false) {
  const c = poseAt(focusAt(b, tall), 0, b, tall), d = [c.t[0] - c.p[0], c.t[1] - c.p[1], c.t[2] - c.p[2]], l = Math.hypot(...d), f = d.map(v => v / l), h = Math.hypot(f[0], f[2]), T = Math.tan(c.fov * Math.PI / 360);
  const q = [X - c.p[0], Y - c.p[1], Z - c.p[2]], z = q[0] * f[0] + q[1] * f[1] + q[2] * f[2]; return [0.5 + (q[0] * -f[2] + q[2] * f[0]) / h / z / T / (tall ? 0.924 : 32 / 9), 0.5 - (-q[0] * f[1] * f[0] / h + q[1] * h - q[2] * f[1] * f[2] / h) / z / T / 2, z];
}
