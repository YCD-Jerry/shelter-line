// Boughs that hang into the picture from above, one after the other along a stretch of way. Their trees stand beside or behind the camera and are never seen, so
// no picture may show where a bough is cut off: its tip goes where it is wanted, and the bough is tilted up behind that until its thick end stays over the upper
// edge at every beat. A wide screen and an upright one look from different places: each has boughs of its own.
//
//   overhead(W, b0, b1, { make: (i) => cherryBough({ seed: 1 + i % 6, reach: 4 }) })
//     make     the i-th bough: it grows from its origin along +x; userData.tip: where it ends, in its own metres      scale: LIFE among people
//     every    beats from one to the next       deep: how many metres before the lens its tip hangs as we come by, [from, to]
//     low      how high in the picture that is, 0 the middle .. 1 the upper edge, [from, to]     side: how far from the middle, 0 .. 1, [from, to]     (every, deep, low, side: { wide, tall } where the two differ)
//     ahead    how far a bough points away from us, into the picture: 0 along the upper edge .. 1 straight ahead       until: from so many metres on it is not drawn (soft boughs)
import * as THREE from 'three';
import { poseAt, focusAt } from 'engine/camera.js';
import { yAt } from 'engine/path.js';
import { LIFE } from './size.js';
import { rng } from './land.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), EDGE = { wide: 2.24, tall: 0.78 }, SEEN = { wide: 1.78, tall: 0.46 };      // (the broadest screen of each kind, and the usual one)
// the camera at a beat: where it stands, where it looks, what is right and up in its picture, half the picture's height one metre before it
const eye = (b, tall) => { const e = poseAt(focusAt(b, tall), yAt(b), b, tall), p = V(...e.p), f = V(...e.t).sub(p).normalize(), right = V().crossVectors(f, UP).normalize(); return { b, p, f, right, up: V().crossVectors(right, f), h: Math.tan(e.fov * Math.PI / 360) }; };
const KINDS = ['wide', 'tall'], of = (o, kind) => o && o.wide !== undefined ? o[kind] : o, either = (W, rows, on = () => true) => W.before((R, cam) => { const up = cam.aspect < 1; rows.forEach((l, i) => { for (const o of l) o.visible = up === (i === 1) && on(o); }); });
export function overhead(W, b0, b1, { make, scale = LIFE, every = 1.4, deep = [7, 8.6], low = [0.45, 0.70], side = [0.1, 0.7], ahead = 0.6, until = 1e9, seed = 1 } = {}) {
  const rows = KINDS.map((kind) => {
    const tall = kind === 'tall', step = of(every, kind), r = rng(seed * 2 + tall), any = (o) => { const [a, b] = of(o, kind); return a + (b - a) * r(); }, out = [], eyes = [];
    for (let b = b0 - 0.8; b <= b1 + 1; b += 0.2) eyes.push(eye(b, tall));
    const q = V(), within = (e, v, m) => { q.subVectors(v, e.p); const d = q.dot(e.f); return d > 0.2 - m && d < until && Math.abs(q.dot(e.right)) < 1.04 * EDGE[kind] * e.h * d + m && q.dot(e.up) < 1.05 * e.h * d + 0.12 + m; };
    // from which beat on it can hang there: no picture shows its thick end any more, and as it comes nothing of it is in the picture (while a view is still turning in, what is ahead can be seen and go out again). null: never
    const since = (b, foot, T) => { let i = eyes.length - 1; while (i >= 0 && !within(eyes[i], foot, 0)) i--; if (i < 0) return -1e9; if (eyes[i].b > b - 1) return null; const m = V().lerpVectors(foot, T, 0.5); for (i++; i < eyes.length && eyes[i].b < b; i++) if (!within(eyes[i], T, 1.6) && !within(eyes[i], m, 1.6)) return eyes[i].b; return null; };
    for (let b = b0 - 1, i = 0; b < b1 + 1; b += step, i++) { const o = make(i), end = o.userData.tip || [3, 0, 0]; let done = false; o.scale.setScalar(scale); o.rotation.order = 'YXZ';
      for (let go = 0; go < 40 && !done; go++) {
        const c = eye(b, tall), s = i % 2 ? 1 : -1, z = any(deep), a = Math.max(0, Math.min(1, ahead + 0.5 * (r() - 0.5))), D = V(c.f.x, 0, c.f.z).normalize().multiplyScalar(a).addScaledVector(c.right, -s * (1 - a)).normalize(), T = V().copy(c.p).addScaledVector(c.f, z).addScaledVector(c.right, s * any(side) * SEEN[kind] * c.h * z).addScaledVector(c.up, any(low) * c.h * z), foot = V();
        for (let k = 0.05; k < 1.05; k += 0.05) { const x = (end[0] * Math.cos(k) + end[1] * Math.sin(k)) * scale, y = (end[1] * Math.cos(k) - end[0] * Math.sin(k)) * scale, w = end[2] * scale, ry = Math.atan2(-D.z, D.x) + Math.atan2(w, x), l = Math.hypot(x, w); foot.set(T.x - D.x * l, T.y - y, T.z - D.z * l); const from = since(b, foot, T); if (from === null) continue; o.userData.since = from; W.add(o, foot.x, foot.z, { y: foot.y, ry }); o.rotation.z = -k; out.push(o); done = true; break; } } }
    return out;
  });
  let now = -1e9; W.each((b) => { now = b; }); either(W, rows, (o) => now >= o.userData.since);
  return rows;
}

// And their shade: on the ground right before us, full of flecks of sun. For every beat or so a tree is set out so that its shade falls there, wherever it has to stand for that
//   shadeBefore(W, b0, b1, { trees: [shadeOnly(cherry({ seed: 1 })), ...], crown: 4.4 })
//     crown    how high the middle of its crown is, in its own metres      across, low: where in the picture its shade falls, -1 the left (lower) edge .. 1, [from, to]
export function shadeBefore(W, b0, b1, { trees, crown = 4.4, scale = LIFE, every = 1.6, across = [-0.8, 0.8], low = [-1.0, -0.62], seed = 1 } = {}) {
  const S = W.cur.keys[0][1].sun, rows = KINDS.map((kind) => {
    const tall = kind === 'tall', step = of(every, kind), r = rng(seed * 2 + 91 + tall), any = (o) => { const [a, b] = of(o, kind); return a + (b - a) * r(); }, out = []; let i = 0;
    for (let b = b0 - 1; b < b1 + 1; b += step, i++) {
      const c = eye(b, tall), [x0, x1] = of(across, kind), x = x0 + (x1 - x0) * ((i * 0.618 + 0.2 * r()) % 1), d = V().copy(c.f).addScaledVector(c.right, x * SEEN[kind] * c.h).addScaledVector(c.up, any(low) * c.h), y = yAt(b), k = (y - c.p.y) / Math.min(-0.05, d.y), H = crown * scale;
      const from = trees[i % trees.length], t = from.clone(); t.children.forEach((m, j) => { const f = from.children[j]; for (const h of ['onBeforeRender', 'onAfterRender', 'customDepthMaterial']) if (f[h]) m[h] = f[h]; });      // (a clone forgets those)
      t.scale.setScalar(scale * (0.94 + 0.12 * r())); out.push(W.add(t, c.p.x + d.x * k + S.x / S.y * H, c.p.z + d.z * k + S.z / S.y * H, { y, ry: r() * Math.PI * 2 }));
    }
    return out;
  });
  either(W, rows); return rows;
}
