// The first look at the city: she, in him, stands at the corner under the round beam and puts his head back. Deep night, sunrise and noon go by while the line walks on through the crossing
// between streams of cars (places/signals.js does all of that). Here he is put into it.
import { signals, ringDay, RISING } from 'places/signals.js';
import { sunRays } from 'places/rays.js';
import { smooth } from 'places/land.js';
import { taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { T } from './level.js';

const DAYBREAK = ringDay(T.CITY + 1, 53);
export const CITYHOURS = DAYBREAK.keys;

export function* crossing(W) {
  const HE = [27.6, -9.6], B = yield* signals(W, T.CITY, T.BACK + 2, { apart: [[...HE, 7]] });
  // he stands alone at the corner beyond the way, his back to us, his head laid back
  const he = taki({ pose: 'up' }); he.scale.setScalar(LIFE); he.traverse((m) => { m.frustumCulled = false; }); B.put(he, ...HE, 0, -0.42);
  W.rush(DAYBREAK.wind); sunRays(W, { path: RISING, k: DAYBREAK.k, strength: (k) => 0.9 * smooth((k - 0.26) / 0.2) * (1 - 0.7 * smooth((k - 0.72) / 0.2)) * (1 - smooth((k - 0.95) / 0.05)) });
  return B;
}
