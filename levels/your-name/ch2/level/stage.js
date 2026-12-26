// A set that goes along with the camera, so that a picture can be held while the line runs on (gate.js, crossing.js do the same by hand).
//
//   const G = stage(W, { mid, from, to, goes })      mid: the beat at which the picture is exactly as laid out; goes: how much of the way it goes along
//     G.S               the group. Its own metres, from the lens of that beat: z into the picture, x to the LEFT, y up from the ground
//     G.at(sx, d)       [x, z] of the point d metres into the picture, sx across it (0 left, 1 right); G.high(sy, d): the height that lies sy down the picture
//     G.on(f)           f(tall): called when the screen is turned, to lay things out for an upright one. G.tall: is it?
import * as THREE from 'three';
import { poseAt, focusAt } from 'engine/camera.js';
import { held } from 'models/core.js';

export function stage(W, { mid, from, to, goes = 0.92 }) {
  const S = new THREE.Group(), K = [false, true].map((tall) => { const f = focusAt(mid, tall, {}), c = poseAt(f, 0, mid, tall), dx = c.t[0] - c.p[0], dz = c.t[2] - c.p[2], h = Math.hypot(dx, dz), v = 2 * Math.tan(c.fov * Math.PI / 360); return { f, p: c.p, a: Math.atan2(dx, dz), pitch: Math.atan2(c.p[1] - c.t[1], h), v, w: v * (tall ? 9 / 19.5 : 16 / 9) }; });
  const st = held({ tall: null }), F = [], G = { S, get tall() { return !!st.tall; }, k: (tall = G.tall) => K[+tall], at: (sx, d, tall = G.tall) => [-(sx - 0.5) * K[+tall].w * d, d], high: (sy, d, tall = G.tall) => { const q = K[+tall]; return q.p[1] + d * Math.tan(Math.atan((0.5 - sy) * q.v) - q.pitch); }, on: (f) => { F.push(f); } }, f = {};
  W.add(S, K[0].p[0], K[0].p[2], { ry: K[0].a });
  W.each((b) => { const tall = innerHeight > innerWidth, q = K[+tall]; if (st.tall !== tall) { st.tall = tall; S.rotation.y = q.a; for (const g of F) g(tall); } focusAt(Math.max(from, Math.min(b, to)), tall, f); S.position.x = q.p[0] + (f.x - q.f.x) * goes; S.position.z = q.p[2] + (f.z - q.f.z) * goes; });
  return G;
}
