// Where chapter 2 goes, in the beats of the chart (STORY.md). The places themselves stand in shared/places/; here is only
// the order, the hour, and the red cord, which lies nowhere but on the way one has to go.
import * as THREE from 'three';
import { held, Kit, craft, box, PAINT as FLAT } from 'models/core.js';
import { posAt, P } from 'engine/path.js';
import { light } from 'places/lights.js';
import { home } from './p_home.js';
import { town } from 'places/town.js';
import { signals } from 'places/signals.js';
import { person } from 'places/folk.js';
import { shinjuku } from 'places/shinjuku.js';
import { crater } from 'places/crater.js';
import { bottle } from 'places/cave.js';
import { station, PLATFORM } from 'places/station.js';
// who they are, seen from behind, at the moment the days change over: he where the line turns blue, she where it turns red
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { shibuya } from 'places/shibuya.js';
import { exit } from 'places/exits.js';
import { rooftop } from 'places/rooftop.js';
import { room } from 'places/room.js';
import { place } from './place.js';
import { door } from 'places/door.js';
import { ribbon } from 'places/cord.js';
import { smooth, wave } from 'places/land.js';
// the last picture is the first one of chapter 3 (its level/apart.js, copied): clear, and far off a cloud with a red light in it
import { gym } from './gym.js';
import { notes } from './notes.js';
import { T } from './level.js';

// chapter 1's last light: awake, the sun just up behind the paper (its level/places.js, SUNUP). K1: a beat of its song in beats of this one
const ROOM = light.room[0], SUNUP = { ...ROOM, sun: { colour: 0xffd8a4, k: 1.8, line: 2.4, x: -14, z: -22, y: 24 }, sky: 0xc0b8d8, ground: 0x9a8066, hemi: 0.7, air: 0x3c4878, top: 0x141c3c, exposure: 1.12, sat: 1.12, film: { ...light.festival[0].film, zen: 0x1c3a80, mid: 0x6a78bc, hor: 0xf0b48c, lit: 0xf0c4b0, sh: 0x5a669c, star: 0.15 } }, K1 = 8.226 / 7.571;
const PAPER = [{ ...light.room[0], fog: [200, 900], exposure: 1.05, sun: { ...light.room[0].sun, colour: 0xffe6c4, k: 3.4, x: -5, z: -22, y: 20 } }, light.room[1]];      // the desk: lamplight and morning at once
// the sun over the lake, on our right: it comes in by the doors and lies on the boards
const GYM = [{ ...light.noon[0], sun: { ...light.noon[0].sun, colour: 0xfff0d2, k: 5.6, x: -20, z: 24, y: 25 }, hemi: 1.1, sky: 0xdfe8f6, ground: 0xc09868, exposure: 1.04, bloom: 0.5 }, { ...light.room[1], pool: 0.2 }];
const HILL = 16;                                                            // every time the same town (seed)

export const PLACES = [
  // the room chapter 1 ended in, the very same picture (its level/places.js, 'door'): she stands before the paper door, the sun behind
  // it. It slides open, and there is the morning
  place('house', -4, [[-4, SUNUP, light.room[1]]], function* (W) { const at = (b) => -4 + (b - 201.5) * K1; yield* home(W, at(176), at(204.5), { stand: [at(195.6), -5.2], look: [at(184), at(193)], rooms: [181, 186.4, 191.8, 197.2].map(at), seed: 3, until: -3.2 }); door(W, { at: -4, ahead: 2.4, kind: 'paper', open: -4, glow: -30 }); }),
  // her town: up through the red gate, and a day goes by over it, from the morning to the evening
  place('home', T.OUTSIDE, [[T.OUTSIDE, ...light.morning], [1.5, ...light.morning], [7.5, ...light.twilight]], (W) => town(W, T.OUTSIDE, T.FIRST + 2, { time: 'morning', seed: HILL }), { early: 1 }),
  // the first time: he wakes up in her room and is her. Her little sister looks in at the door and says nothing
  place('hers', T.FIRST, [[T.FIRST, ...light.room]], function* (W) {
    yield* home(W, T.FIRST, T.CITY + 1, { bed: [17.6, -5.6], rooms: [23, 29], seed: 5, left: -10.6, right: 10.2, until: 31 });
    stand(W, mitsuha({ pose: 'stand' }), { b: 19.4, x: 0.8, foot: 0.97, face: 'left' }); stand(W, person({ who: 'kidF', pose: 'stand', a: 0xc25a78, b: 0x2f6a66, hair: 'tail' }), { b: 25.6, x: 0.24, foot: 0.93, face: 'right' }); }, { early: 1 }),
  // and she, in him, stands in a street and puts her head back: from the night into the day, under the round beam
  place('city', T.CITY, [[T.CITY, ...light.cityDawn], [36, ...light.cityDawn], [42, ...light.noon]], function* (W) { yield* signals(W, T.CITY, T.BACK + 2, { time: 'dawn', cross: 0.6 }); stand(W, taki({ pose: 'up' }), { b: 46, x: 0.2, foot: 1.04, face: 'right' }); }, { early: 1 }),
  // the train she takes is the wrong one
  place('commute', T.BACK, [[T.BACK, ...PLATFORM]], function* (W) { yield* station(W, T.BACK, T.NOTES + 2); stand(W, taki({ pose: 'stand' }), { b: 63.4, x: 0.60, foot: 0.70, face: 'here' }); }),      // (under the name of the wrong stop, beyond the way: nearer to us he would walk across the line's head)
  // what they write to each other
  place('notes', T.NOTES, [[T.NOTES, ...PAPER]], function* (W) { const { at, RY } = yield* notes(W, T.NOTES, T.LAKE1);
    // at the end of the desk the two of them, as large as the picture is, he before his books, she before her paper doors: first she shouts, then he, then both
    // (upright the picture is narrow: smaller, and closer together)
    const she = mitsuha({ pose: 'phone', faces: ['shout', 'closed'] }), he = taki({ pose: 'phone', faces: ['shout', 'closed'] }), lay = held({ tall: null });
    const put = (o, s, ry, size, y) => { const q = at(T.LAKE1 + 10, s); o.scale.setScalar(size); o.position.set(q.x, y, q.z); o.userData.top = y; o.rotation.y = RY + Math.PI + ry; };
    for (const o of [she, he]) { W.add(o, 0, 0); o.visible = false;      // (as tall as a tower: they would look over the houses of the places before and after)
      o.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); }
    W.each(b => { const up = smooth((b - T.NOTES - 0.7) / 1.1) * smooth((T.LAKE1 - 0.8 - b) / 1.1); she.visible = he.visible = up > 0.001; const tall = innerHeight > innerWidth; if (lay.tall !== tall) { lay.tall = tall; if (tall) { put(she, 41, -0.2, 72, -84); put(he, 1, 0.05, 66, -84); } else { put(she, 64, -0.3, 100, -115); put(he, -5, -0.1, 90, -116); } }
      for (const o of [she, he]) o.position.y = o.userData.top - 75 * (1 - up);      // they come up from behind the desk, and duck again before the picture changes: the cut would go right through them
      if (b > 75 && b < 79.6 || b > 83.6) she.userData.face('shout'); else she.userData.face('calm', b); if (b > 79.6) he.userData.face('shout'); else he.userData.face('calm', b); }); }, { early: 1 }),
  // the refrain: a day by her lake, a day in his city, and again, quicker and quicker, till evening comes to both
  place('lake1', T.LAKE1, [[T.LAKE1, ...light.morning]], (W) => town(W, T.LAKE1, T.CITY1 + 2, { time: 'morning', seed: HILL }), { early: 1 }),
  place('city1', T.CITY1, [[T.CITY1, ...light.noon]], (W) => shinjuku(W, T.CITY1, T.LAKE2 + 2, { time: 'day', gate: 0.95 }), { early: 1 }),
  place('lake2', T.LAKE2, [[T.LAKE2, ...light.twilight]], (W) => town(W, T.LAKE2, T.CITY2 + 2, { time: 'dusk', seed: HILL }), { early: 1 }),
  place('city2', T.CITY2, [[T.CITY2, ...light.cityDusk]], (W) => shinjuku(W, T.CITY2, T.GYM + 2, { time: 'night', gate: 0.95 }), { early: 1 }),
  // ---- each in the other's life. He plays ball in her gymnasium, and the girls look round
  place('gym', T.GYM, [[T.GYM, ...GYM]], (W) => gym(W, T.GYM, T.SERVE + 2, { until: T.SERVE - 1.6 }), { early: 1 }),
  place('serve', T.SERVE, [[T.SERVE, ...light.magic]], (W) => shibuya(W, T.SERVE, T.LOGS + 2, { time: 'dusk' }), { early: 1 }),
  place('logs', T.LOGS, [[T.LOGS, ...light.gold]], (W) => town(W, T.LOGS, T.CAFE + 2, { time: 'dusk', seed: HILL }), { early: 1 }),
  place('cafe', T.CAFE, [[T.CAFE, ...light.crossing]], (W) => shibuya(W, T.CAFE, T.SEW + 2, { time: 'day' }), { early: 1 }),
  place('sew', T.SEW, [[T.SEW, ...light.room]], (W) => room(W, T.SEW, T.MOON + 2, { stand: false }), { early: 1 }),
  place('moon', T.MOON, [[T.MOON, ...light.festival]], (W) => town(W, T.MOON, T.COMB + 2, { time: 'dusk', seed: HILL }), { early: 1 }),
  place('comb', T.COMB, [[T.COMB, ...light.room]], (W) => room(W, T.COMB, T.TIE + 2, { stand: false }), { early: 1 }),
  place('tie', T.TIE, [[T.TIE, ...light.room]], (W) => room(W, T.TIE, T.WAYI + 2, { stand: false }), { early: 1 }),
  place('wayi', T.WAYI, [[T.WAYI, ...light.morning]], (W) => town(W, T.WAYI, T.WAYT + 2, { time: 'morning', seed: HILL }), { early: 1 }),
  place('wayt', T.WAYT, [[T.WAYT, ...light.exit]], (W) => exit(W, T.WAYT, T.LAKED + 2, { place: 'sendagaya' }), { early: 1 }),
  place('laked', T.LAKED, [[T.LAKED, ...light.morning], [T.LAKED + 6, ...light.twilight]], (W) => town(W, T.LAKED, T.CITYD + 2, { time: 'morning', seed: HILL }), { early: 1 }),
  place('cityd', T.CITYD, [[T.CITYD, ...light.noon], [T.CITYD + 6, ...light.cityDusk]], (W) => shinjuku(W, T.CITYD, T.ROOF + 2, { time: 'day', gate: 0.95 }), { early: 1 }),
  place('roof', T.ROOF, [[T.ROOF, ...light.cityNight]], (W) => rooftop(W, T.ROOF, T.DUSKI + 2, {}), { early: 1 }),
  place('duski', T.DUSKI, [[T.DUSKI, ...light.twilight]], (W) => town(W, T.DUSKI, T.DUSKT + 2, { time: 'dusk', seed: HILL }), { early: 1 }),
  place('duskt', T.DUSKT, [[T.DUSKT, ...light.magic]], (W) => shibuya(W, T.DUSKT, T.SKY + 2, { time: 'dusk' }), { early: 1 }),
  place('sky', T.SKY, [[T.SKY, ...light.twilight]], (W) => rooftop(W, T.SKY, T.END + 6, {}), { early: 1 }),
];
