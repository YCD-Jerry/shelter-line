// Where chapter 2 goes, in the beats of the chart (STORY.md). The places themselves stand in shared/places/; here is only
// the order, the hour, and the red cord, which lies nowhere but on the way one has to go.
import { posAt, P } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town, gone } from 'places/town.js';
import { tokyo } from 'places/tokyo.js';
import { rim } from 'places/rim.js';
import { crater } from 'places/crater.js';
import { door } from 'places/door.js';
import { ribbon } from 'places/cord.js';
import { T } from './level.js';

const CLEARER = { ...light.mist[0], fog: [60, 420] };                        // no rain yet: the water has to be seen from one end to the other
const HILL = 16, END = 240;                                                 // HILL: every time the same town (seed)

// a length of the cord on the way itself, beside the line, from beat a to beat b: it goes round the corners with it
function cord(W, a, b) {
  const L = [{ beat: a, ...posAt(a) }, ...P.filter(p => p.beat > a && p.beat < b), { beat: b, ...posAt(b) }], S = 1.15, pts = [];
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(l / 1.6)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const k = j / n, w = 0.10 * Math.sin((p.beat + (q.beat - p.beat) * k) * 5.3); pts.push([p.x + (q.x - p.x) * k + S + w, 0.1, p.z + (q.z - p.z) * k - S + w]); } }
  return W.add(ribbon(pts, { width: 0.1, sway: 0, name: 'red cord' }), 0, 0);
}
const place = (id, from, keys, build) => ({ id, from, keys, build });

export const PLACES = [
  place('home', -4, [[-4, ...light.morning]], function* (W) { yield* town(W, -4, T.CITY + 2, { time: 'morning', seed: HILL }); door(W, { at: -2.4, kind: 'paper', open: -4 }); }),
  // one city, one long day: the rain is over, the lamps come on
  place('city', T.CITY, [[T.CITY, ...light.rain], [T.BACK + 4, ...light.rain], [T.BACK + 22, ...light.evening]],
    function* (W) { yield* tokyo(W, T.CITY, T.TOWN2 + 2, { time: 'rain' }); for (const [a, b] of [[58, 62], [66, 70], [74, 78], [82, 86]]) cord(W, a, b); }),
  // the refrain: from day to day, quicker and quicker
  place('home2', T.TOWN2, [[T.TOWN2, ...light.morning]], function* (W) { yield* town(W, T.TOWN2, T.CITY2 + 2, { time: 'morning', seed: HILL }); }),
  place('city2', T.CITY2, [[T.CITY2, ...light.rain]], function* (W) { yield* tokyo(W, T.CITY2, T.TOWN3 + 2, { time: 'rain', seed: 41 }); }),
  place('home3', T.TOWN3, [[T.TOWN3, ...light.twilight]], function* (W) { yield* town(W, T.TOWN3, T.CITY3 + 2, { time: 'dusk', seed: HILL }); }),
  place('city3', T.CITY3, [[T.CITY3, ...light.cityNight]], function* (W) { yield* tokyo(W, T.CITY3, T.FEAST + 2, { time: 'night', seed: 42 }); }),
  place('feast', T.FEAST, [[T.FEAST, ...light.festival], [T.OUT, ...light.festival], [T.OUT + 2, ...light.hush]], function* (W) { yield* town(W, T.FEAST, T.GONE + 2, { time: 'festival', seed: HILL }); }),
  // nobody; the same slope
  place('gone', T.GONE, [[T.GONE, CLEARER, light.mist[1]]], function* (W) { yield* gone(W, T.GONE, T.RIM + 2, { seed: HILL, lake: T.GONE + 12 }); }),
  place('rim', T.RIM, [[T.RIM, ...light.mist]], function* (W) { yield* rim(W, T.RIM, T.BOWL + 2, { rain: true, tree: T.BAND + 10 }); }),
  place('bowl', T.BOWL, [[T.BOWL, ...light.mist]], function* (W) { yield* crater(W, T.BOWL, END, { time: 'rain', mouth: true }); cord(W, T.THERE, T.DOOR - 1.2); door(W, { at: T.DOOR, kind: 'stone' }); }),
];
