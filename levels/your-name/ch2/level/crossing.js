// The first look at the city: she, in him, stands under the round beam and puts her head back. The picture is held while deep night,
// sunrise and noon go by over it, a step with every tap, and at every tap the lights change (places/signals.js does all of that, and
// goes along with the line). Here he is put into it, and the hours are laid on the taps.
import { signals, ringView, RINGHOURS } from 'places/signals.js';
import { taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { ticks } from './ticks.js';
import { T } from './level.js';

// (the way has to be read by night too: a little more of the sky's light on the road than the picture alone would ask for)
const seen = ([k, L, F]) => k < 0.4 ? [k, { ...L, sun: { ...L.sun, k: L.sun.k + 0.3 }, hemi: L.hemi * 1.25, exposure: L.exposure * 1.05 }, F] : [k, L, F];
export const CITYHOURS = ticks(T.CITY + 1, 47.5, { hours: RINGHOURS.map(seen) });

export function* crossing(W) {
  const B = yield* signals(W, T.CITY, T.BACK + 2, { ride: 1 });
  // he stands at the left edge of the picture, as far as he can be seen: his back, his head laid back
  const he = taki({ pose: 'up' }), [l, , z] = ringView(0).p; he.scale.setScalar(LIFE); he.position.set(l + 1.9, 1.0, z + 6.3); he.traverse((m) => { m.frustumCulled = false; }); B.set.add(he);
  W.rush((b) => 300 * CITYHOURS.k(b));
  return B;
}
