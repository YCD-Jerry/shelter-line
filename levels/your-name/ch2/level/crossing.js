// The first look at the city: she, in him, stands under the round beam and puts her head back. The picture is held while deep night,
// sunrise and noon go by over it, a step with every tap, and at every tap the lights change (places/signals.js).
// The line runs on all the while: the beam and the towers go along with the camera, all but a little; only the road passes by.
import { signals, ringView, RINGLIGHT } from 'places/signals.js';
import { focusAt, poseAt } from 'engine/camera.js';
import { taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { ticks } from './ticks.js';
import { T } from './level.js';

const S2 = Math.SQRT1_2, GOES = 0.97, HELD = 38;                      // HELD: the beat at which the picture is exactly the one signals.js is built for
const { dawn, day } = RINGLIGHT, [N, NF] = RINGLIGHT.night;
// (the way has to be read by night too: more of the sky's light on the road than the picture alone would ask for)
const night = [{ ...N, sun: { ...N.sun, k: 0.6 }, hemi: 1.15, exposure: 1.12 }, NF];
export const CITYHOURS = ticks(T.CITY + 1.6, 47, { hours: [[0, ...night], [0.26, ...night], [0.48, ...dawn], [0.62, ...dawn], [1, ...day]] });

export function* crossing(W) {
  const B = yield* signals(W, T.CITY, T.BACK + 2), { set, home } = B;
  // how far the everyday camera of that beat stands from the place the picture is seen from
  const off = [false, true].map((tall) => { const f = focusAt(HELD, tall, {}), c = poseAt(f, 0, HELD, tall), [l, , z] = ringView(0, tall).p; return { f, x: c.p[0] - (l + z) * S2, z: c.p[2] - (z - l) * S2 }; }), f = {};
  // (the four bushes in its lower right corner would lie before the head of the line)
  for (const m of set.children) if (m.isInstancedMesh && m.count === 4) m.visible = false;
  // he stands at the left edge of the picture, as far as he can be seen: his back, his head laid back
  const he = taki({ pose: 'up' }), [l, , z] = ringView(0).p; he.scale.setScalar(LIFE); he.position.set(l + 1.9, 0, z + 6.3); he.traverse((m) => { m.frustumCulled = false; }); set.add(he);
  W.rush((b) => 300 * CITYHOURS.k(b));
  W.each((b) => { const tall = innerHeight > innerWidth, o = off[+tall]; focusAt(Math.max(b, T.CITY), tall, f); set.position.set(o.x + (f.x - o.f.x) * GOES, 0, o.z + (f.z - o.f.z) * GOES); });
  return B;
}
