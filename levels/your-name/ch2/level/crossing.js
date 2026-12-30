// The first look at the city: she, in him, stands at the corner under the round beam and puts his head back. Deep night, sunrise and noon go by while the line walks on through the crossing
// between streams of cars (places/signals.js does all of that). Here he is put into it.
import { signals, RINGHOURS, RINGLIGHT, RISING } from 'places/signals.js';
import { lapse } from 'places/lapse.js';
import { sunRays } from 'places/rays.js';
import { smooth } from 'places/land.js';
import { taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { T } from './level.js';

// the sky as in the film's three pictures of it: slate at night, at sunrise deep blue above a narrow band of lilac and cream, then a strong blue; few clouds, and small ones
const sky = ([L, F], film) => [{ ...L, film: { ...L.film, ...film } }, F], SKIES = new Map([
  [RINGLIGHT.night, sky(RINGLIGHT.night, { cum: 0.36 })],
  [RINGLIGHT.dawn, sky(RINGLIGHT.dawn, { cum: 0.40, deck: 0.2 })],
  [RINGLIGHT.rise, sky(RINGLIGHT.rise, { zen: 0x12305e, mid: 0x4468a0, hor: 0xf6d8cc, squeeze: 0.75, lit: 0xf0c4b4, cum: 0.42, deck: 0.25, flare: 0.5 })],
  [RINGLIGHT.day, sky(RINGLIGHT.day, { zen: 0x1a4c90, mid: 0x4680bc, hor: 0xc4d6ea, squeeze: 0.8, cum: 0.42, deck: 0.15, flare: 0.25 })]]);
const HOURS = RINGHOURS.map(([k, ...a]) => { const n = Object.values(RINGLIGHT).find((q) => q[0] === a[0]); return [k, ...SKIES.get(n)]; });
const DAYBREAK = lapse(T.CITY + 1, 53, HOURS, { path: RISING, wind: 3400 });
export const CITYHOURS = DAYBREAK.keys;

export function* crossing(W) {
  const HE = [27.6, -9.6], B = yield* signals(W, T.CITY, T.BACK + 2, { apart: [[...HE, 7]] });
  // he stands alone at the corner beyond the way, his back to us, his head laid back
  const he = taki({ pose: 'up' }); he.scale.setScalar(LIFE); he.traverse((m) => { m.frustumCulled = false; }); B.put(he, ...HE, 0, -0.42);
  W.rush(DAYBREAK.wind); sunRays(W, { path: RISING, k: DAYBREAK.k, strength: (k) => 0.9 * smooth((k - 0.26) / 0.2) * (1 - 0.7 * smooth((k - 0.72) / 0.2)) * (1 - smooth((k - 0.95) / 0.05)) });
  return B;
}
