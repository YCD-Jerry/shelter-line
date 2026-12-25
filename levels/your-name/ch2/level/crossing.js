// The first look at the city: she, in him, stands at the corner under the round beam and puts his head back. Deep night, sunrise and noon go by while the line walks on through the crossing
// (places/signals.js does all of that, and changes its lights once). Here he is put into it.
import { signals, ringKeys } from 'places/signals.js';
import { taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { smooth, clamp } from 'places/land.js';
import { T } from './level.js';

// (the way has to be read by night too: a little more of the sky's light on the road than the picture alone would ask for)
const FROM = T.CITY + 1, TO = 47.5, seen = ([b, L, F]) => b < FROM + 0.4 * (TO - FROM) ? [b, { ...L, sun: { ...L.sun, k: L.sun.k + 0.3 }, hemi: L.hemi * 1.25, exposure: L.exposure * 1.05 }, F] : [b, L, F];
export const CITYHOURS = ringKeys(FROM, TO).map(seen);

export function* crossing(W) {
  const B = yield* signals(W, T.CITY, T.BACK + 2, { change: 36.3 });
  // he stands at the kerb beyond the way, his back to us, his head laid back
  const he = taki({ pose: 'up' }); he.scale.setScalar(LIFE); he.traverse((m) => { m.frustumCulled = false; }); B.put(he, 15.4, 0.8, 0, 0.1);
  W.rush((b) => 300 * smooth(clamp((b - FROM) / (TO - FROM))));
  return B;
}
