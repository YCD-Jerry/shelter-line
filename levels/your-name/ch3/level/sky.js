// The comet of this chapter: one and the same from the first star to the fall. It never leaves the sky once it is there; every
// place finds it bigger. At `split` the red piece comes off, and sinks a little further with every place after it.
//   to: where it comes down, place by place (comet.js falling()): always the town, so that one sees all along what it is going to hit
//   KEYS: [beat, which way (radians from +x toward +z), how high, how big (0.25 a star with a tail, 1 fills the sky)]
import { clamp, smooth, held } from 'models/core.js';
import { SKY } from 'engine/skies.js';
import { falling } from 'places/comet.js';

const eased = (k) => k * k * (3 - 2 * k);
export function night(W, { from, split, hit, gone, keys, dir = [-0.5, 0.86], over = [0.88, 0.47], turnAt = [78, 90], to = null }) {
  if (to) falling(W, { from: split, hit, to });
  const st = held({ on: false }), at = (b) => { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= b) i++; const p = keys[i], q = keys[i + 1], k = eased(clamp((b - p[0]) / (q[0] - p[0]))); return p.map((v, j) => v + (q[j] - v) * k); };
  W.each((b) => { const c = SKY.comet.value; if (b < from || b > gone + 1.5) { if (st.on) { st.on = false; c.set(0, 0, 0, 1); } return; } st.on = true;
    const [, az, el, size] = at(b), S = smooth((b - split) / 4), F = clamp((b - split - 2) / (hit - split - 2)), t = eased(clamp((b - turnAt[0]) / (turnAt[1] - turnAt[0]))), dx = dir[0] + (over[0] - dir[0]) * t, dy = dir[1] + (over[1] - dir[1]) * t, l = size / Math.hypot(dx, dy);
    c.set(smooth((b - from) / 3) * (1 - smooth((b - gone) / 1.4)), S * (1 - smooth((b - hit) / 0.1)), F * (0.55 + 0.45 * F), 1.7 + 0.9 * smooth((b - from) / 30)); SKY.cHead.value.set(az, el); SKY.cDir.value.set(dx * l, dy * l); });
}
