// What he sees, and where he wakes. The painted passage is shared/vision; the room and the town are the ones of the days they changed places.
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { door } from 'places/door.js';
import { home } from '../../ch2/level/p_home.js';
import { place } from '../../ch2/level/place.js';
import { vision } from 'vision/vision.js';
import { T } from './plan.js';

const HILL = 16;                                                            // every time the same town (seed)
export const PLACES = [
  place('waking', T.room, [[T.vision, ...light.waking], [T.room + 3, ...light.room]], function* (W) {
    vision(W, T.vision); yield* home(W, T.room, T.town + 1, { bed: [T.room + 1.8, -6.2], rooms: [T.room + 3.6], seed: 1, until: T.town - 0.8 }); door(W, { at: T.town - 0.8, kind: 'paper', open: T.open });
  }, { early: 1 }),
  place('eve', T.town, [[T.town, ...light.gold]], (W) => town(W, T.town, T.end + 1, { time: 'festival', seed: HILL, spare: (s, r) => r < -9.5 && r > -60 }), { early: 1 }),
];
