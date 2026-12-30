// Where chapter 2 goes, in the beats of the chart (STORY.md). The places themselves stand in shared/places/; here is only
// the order, the hour, and the red cord, which lies nowhere but on the way one has to go.
import * as THREE from 'three';
import { held } from 'models/core.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { BAKE } from './bake.js';
import { crossing, CITYHOURS } from './crossing.js';
import { trattoria, DINNER } from 'places/trattoria.js';
import { LIFE } from 'places/size.js';
import { cafe } from 'places/cafe.js';
import { cafelogs } from 'places/cafelogs.js';
import { person } from 'places/folk.js';
import { shinjuku } from 'places/shinjuku.js';
import { station, PLATFORM } from 'places/station.js';
// who they are, seen from behind, at the moment the days change over: he where the line turns blue, she where it turns red
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { shibuya } from 'places/shibuya.js';
import { exit } from 'places/exits.js';
import { STATIONSUMMER } from 'places/sendagaya.js';
import { SOUTHLIGHT } from 'places/southexit.js';
import { moatdeck, MOATLIGHT } from 'places/moatdeck.js';
import { keyakizaka, KEYAKILIGHT } from 'places/keyakizaka.js';
import { place } from './place.js';
import { smooth } from 'places/land.js';
// the last picture is the first one of chapter 3 (its level/apart.js, copied): clear, and far off a cloud with a red light in it
import { gate, LOWSUN, SUNWAY } from './gate.js';
import { lesson, AFTER } from './lesson.js';
import { maples, MAPLES, cedars, CEDARS, leaf, LEAF } from './climb.js';
import { cords, summit, bowl, CORDS, SUMMIT, BOWL } from './climb2.js';
import { lapse } from 'places/lapse.js';
import { glass } from './glass.js';
import { hersRoom, HERS } from './hers.js';
import { lastsky } from './lastsky.js';
import { sew } from './sew.js';
import { gym } from './gym.js';
import { notes, NOTED } from './notes.js';
import { shinjukuDay, dayKeys } from 'places/day.js';
import { schoolroof } from 'places/schoolroof.js';
import { way } from 'places/way.js';
import { T, CITYDAY } from './level.js';

const PAPER = [{ ...light.room[0], fog: [200, 900], exposure: 1.05, sun: { ...light.room[0].sun, colour: 0xffe6c4, k: 3.4, x: -5, z: -22, y: 20 } }, light.room[1]];      // the desk: lamplight and morning at once
const TILES = [{ ...PAPER[0], sky: 0xd0e2f0, ground: 0x9ab0c0, hemi: 0.9, sun: { ...PAPER[0].sun, colour: 0xf4f6ff, k: 2.9 }, exposure: 1.0 }, { ...light.room[1], shade: [0.86, 0.94, 1.08], pool: 0 }];      // a bathroom in a flat, daylight and white tiles
// the same light with the sun behind a hill, a house, a rock: nothing of it in the lens (k: what still comes through the leaves of a tree)
const hidden = ([l, f], k = 0) => [{ ...l, film: { ...l.film, flare: k * l.film.flare } }, f];
// one day over the gate: the sun behind our left shoulder, then low behind the wood on the right, then the moon
const DAYL = light.morning[0], DUSKL = light.magic[0], NIGHTL = light.festival[0], gateSun = (colour, k, x, z, y, line) => ({ colour, k, x, z, y, line });
const DAYHOURS = [
  [0, { ...DAYL, con: 1.2, sun: gateSun(0xfff0d0, 5.2, 4, -30, 30, 4.4), sky: 0xa4c4f4, ground: 0x6f7a5c, hemi: 0.85, fog: [220, 1500], film: { ...DAYL.film, zen: 0x1f62c0, mid: 0x4f9ce4, hor: 0xa8daf6, cum: 0.7, high: 0.3, sunE: 0.7, disc: 1, star: 0, flare: 0 } }, { ...light.morning[1], cloud: 0.3 }],
  [0.34, { ...DAYL, con: 1.2, sun: gateSun(0xffe4b4, 5.0, 24, -10, 24, 4.4), sky: 0xa4b8ec, ground: 0x7c765c, hemi: 0.8, fog: [220, 1500], film: { ...DAYL.film, zen: 0x2a66b8, mid: 0x6ea6dc, hor: 0xd4e2ec, cum: 0.8, high: 0.4, sunE: 0.4, disc: 1, star: 0, flare: 0 } }, { ...light.morning[1], cloud: 0.3 }],
  [0.58, { ...DUSKL, con: 1.14, sun: gateSun(0xff9464, 1.0, 30, 18, 12, 3.4), sky: 0x8cb0c0, ground: 0x46604c, hemi: 1.12, fog: [220, 1500], air: 0x9aa4b8, film: { ...DUSKL.film, zen: 0x3a68a8, mid: 0xccbca4, hor: 0xffdc98, squeeze: 0.8, far: 0x6286a8, foot: 0xc0b0a4, lit: 0xffc898, sh: 0x6c7098, high: 0.75, sunE: 0.12, cum: 0.7, disc: 1, star: 0, flare: 0 } }, { ...light.magic[1], cloud: 0.2, rimK: 0.3, shade: [0.84, 0.94, 1.04] }],
  [0.74, { ...DUSKL, con: 1.14, sun: gateSun(0xc08098, 0.8, 30, 18, 14, 3.2), sky: 0x7890b8, ground: 0x46545c, hemi: 0.72, fog: [220, 1400], air: 0x6c7898, film: { ...DUSKL.film, zen: 0x182e64, mid: 0x6c88ac, hor: 0xffb880, squeeze: 0.95, far: 0x3a5a84, foot: 0x7486a8, lit: 0xe09890, sh: 0x46507a, sunE: -0.04, cum: 0.5, disc: 0, star: 0.35, flare: 0 } }, { ...light.magic[1], cloud: 0, rimK: 0.25, shade: [0.84, 0.94, 1.06] }],
  [0.80, { ...NIGHTL, sun: gateSun(0xa8c0f0, 1.1, 4, -28, 30, 3), hemi: 0.8, sky: 0x7c90c8, ground: 0x3c465c, fog: [200, 1300], film: { ...NIGHTL.film, zen: 0x182a4c, mid: 0x34487a, hor: 0x64688c, star: 0.8, cum: 0.6 } }, { ...light.festival[1], cloud: 0 }],
  [1, { ...NIGHTL, sun: gateSun(0xa8c0f0, 2.0, 4, -28, 30, 3), hemi: 0.66, sky: 0x8494bc, ground: 0x46505c, exposure: 1.06, sat: 0.92, fog: [200, 1300], film: { ...NIGHTL.film, zen: 0x182a4c, mid: 0x304c74, hor: 0x587090, star: 1, cum: 0.6 } }, { ...light.festival[1], cloud: 0 }]];
// (the gate's own evening: the sun sinks behind the cedars one sees through it, the sky burns behind them, then the blue hour)
const lowSun = (colour, k, line, el = 18) => { const c = Math.cos(LOWSUN.az * Math.PI / 180), s = Math.sin(LOWSUN.az * Math.PI / 180), h = 40 * Math.cos(el * Math.PI / 180); return gateSun(colour, k, c * h, s * h, 40 * Math.sin(el * Math.PI / 180), line); };
const NOON = [0, 1].map(i => ({ ...DAYHOURS[i][1], film: { ...DAYHOURS[i][1].film, heapAt: DUSKL.film.heapAt, heapWide: 2 } }));      // (one and the same great cloud on the left of the gate the whole day long)
const SINKS = [{ ...NOON[1], sun: lowSun(0xffe0b0, 4.0, 1.6, 32), film: { ...NOON[1].film, zen: 0x1f5cc0, mid: 0x7cb0e4, hor: 0xfff0d0, lit: 0xfff0dc, high: 0.75, deck: 0.3, sunE: LOWSUN.e, disc: 0 } }, DAYHOURS[1][2]];
const GOLD = [{ ...DUSKL, con: 1.16, exposure: 1.06, sun: lowSun(0xffa860, 2.6, 0.5), sky: 0x8c9cd0, ground: 0x5c5664, hemi: 0.95, fog: [220, 1500], air: 0xb49aa8, film: { ...DUSKL.film, zen: 0x2a4a9c, mid: 0xf0a888, hor: 0xffd090, squeeze: 0.9, lit: 0xffb890, litK: 1.1, sh: 0x5c5490, sunC: 0xffcc90, sunE: LOWSUN.e, high: 0.75, deck: 0.5, cum: 0.7, disc: 1, behind: 0, star: 0, flare: 0 } }, { ...light.magic[1], cloud: 0, rim: [1, 0.70, 0.44], rimK: 0.8, shade: [0.80, 0.86, 1.08] }];
const HONEY = [{ ...GOLD[0], sun: lowSun(0xffc888, 3.4, 0.7, 24), hemi: 0.95, sky: 0xa0b0dc, ground: 0x6c6460, film: { ...GOLD[0].film, zen: 0x3468bc, mid: 0xf4d2a4, hor: 0xffe4a8, lit: 0xffe2bc, sh: 0x8c8cb8 } }, { ...GOLD[1], rimK: 0.6, shade: [0.84, 0.88, 1.06] }];
const ROSE = [{ ...GOLD[0], sun: lowSun(0xd88890, 1.0, 1.2), sky: 0x7484c4, ground: 0x484a60, hemi: 0.80, air: 0x6c6c94, film: { ...GOLD[0].film, zen: 0x1c2c68, mid: 0xd8806c, hor: 0xffa868, squeeze: 1.05, lit: 0xe08478, litK: 1, sh: 0x3c3c70, disc: 0, star: 0.35 } }, { ...GOLD[1], rimK: 0.4, shade: [0.80, 0.88, 1.08] }];
const STARRY = [{ ...DAYHOURS[4][1], sun: gateSun(0xa8c0f0, 1.7, 4, -28, 30, 3), sky: 0x7c90d0, ground: 0x3c4660, hemi: 0.72, sat: 0.92, con: 1.24, film: { ...DAYHOURS[4][1].film, heapAt: DUSKL.film.heapAt, heapWide: 2, zen: 0x0c182c, mid: 0x1c2f4a, hor: 0x34506c, squeeze: 0.9, star: 1, cum: 0.45 } }, DAYHOURS[4][2]];
// (between dusk and the moon there is a moment without any light of its own: there it changes sides)
const BLUEHOUR = [{ ...ROSE[0], sun: lowSun(0x8890c8, 0.1, 2.4), sky: 0x7480c8, ground: 0x3e4460, hemi: 0.76, air: 0x505c88, film: { ...ROSE[0].film, zen: 0x10203e, mid: 0x2e4262, hor: 0x6c7088, lit: 0x5c6880, sh: 0x202e48, star: 0.7, cum: 0.40, deck: 0.30 } }, ROSE[1]], MOONRISE = [{ ...BLUEHOUR[0], sun: { ...STARRY[0].sun, k: 0.1 } }, STARRY[1]];
const dark = ([L]) => [{ ...L, sun: { ...L.sun, k: 0.004 } }];      // (the drawing shows a weak light as clearly as a strong one: only at next to nothing can it change sides unseen)
const over = ([L, F], film) => [{ ...L, film: { ...L.film, ...film } }, F];
const GATEDAY = lapse(T.OUTSIDE, T.FIRST - 0.9, [[0, ...over([NOON[0], DAYHOURS[0][2]], { cum: 0.56, deck: 0.22 })], [0.20, ...over([NOON[1], DAYHOURS[1][2]], { cum: 0.80, deck: 0.42 })], [0.38, ...over(SINKS, { cum: 0.72, deck: 0.36, disc: 1, zen: 0x2c5cb0, mid: 0x7ca4dc, hor: 0xf0e4d8 })], [0.51, ...over(HONEY, { cum: 0.78, deck: 0.50, zen: 0x5a70b8, mid: 0xe0a8a8, hor: 0xffe4a4 })], [0.62, ...over(GOLD, { cum: 0.84, deck: 0.62, zen: 0x56609c, mid: 0xdc9498, hor: 0xffd898 })], [0.73, ...over(ROSE, { deck: 0.58 })],
  [0.75, ...BLUEHOUR], [0.82, ...dark(BLUEHOUR)], [0.86, ...dark(MOONRISE)], [0.95, MOONRISE[0]], [1, ...over(STARRY, { cum: 0.60, deck: 0.22 })]].map(([k, L, F]) => [k, { ...L, film: { ...L.film, disc: 0 } }, F]), { path: SUNWAY, wind: 3600 });      // (disc: 0: the sun is the one in gate.js, which can go down behind the mountain. The sky's own hangs a little beside it, and there were two)
// the same day over the lake
// (seen from the water: the sun goes over behind us and sinks into the lake, so that its last light lies on the houses)
const OVERLAKE = [[-2, 26, 32, 5.0], [-14, 26, 25, 5.0], [-26, 20, 12, 3.4], [-28, 16, 8, 1.0], [-10, 26, 28, 1.3], [-10, 26, 28, 2.2]];
const LAKEDAY = lapse(T.LAKED, T.CITYD - 2.1, DAYHOURS.map(([k, a, b], i) => { const [x, z, y, s] = OVERLAKE[i]; return [k, { ...a, sun: { ...a.sun, x, z, y, k: s } }, b]; }), { wind: 2600 });
// the sun over the lake, on our right: it comes in by the doors and lies on the boards
const GYM = [{ ...light.noon[0], sun: { ...light.noon[0].sun, colour: 0xfff0d2, k: 5.6, x: -20, z: 24, y: 25 }, hemi: 1.1, sky: 0xdfe8f6, ground: 0xc09868, exposure: 1.04, bloom: 0.5 }, { ...light.room[1], pool: 0.2 }];
const LASTEVENING = [{ ...light.valley[0], film: { ...light.valley[0].film, deck: 0.5 } }, light.valley[1]];      // the last evening in the town: the whole sky is on fire
const EVENING = [{ ...NIGHTL, sun: gateSun(0x9cd4ff, 2.6, 30, 22, 26, 3), hemi: 0.95, sky: 0x8494c4, ground: 0x4c5068, exposure: 1.08, sat: 1.04, fog: [200, 1300], film: { ...NIGHTL.film, zen: 0x0b1834, mid: 0x182e58, hor: 0x3c5c88, star: 0, cum: 0, high: 0.15 } }, { ...light.festival[1], cloud: 0 }];      // the stars are lastsky.js's own
const LAMP = [{ ...PAPER[0], sun: { ...PAPER[0].sun, colour: 0xffcf8c, k: 5.0, x: -7, z: -14, y: 24 }, sky: 0x6a7cb0, ground: 0x5a4a50, hemi: 0.42, air: 0x20264a, top: 0x141a34, exposure: 1.12, sat: 1.1, bloom: 0.7, film: NIGHTL.film }, { ...light.room[1], pool: 0.2 }];      // one lamp over the work, the rest of the room dark, and outside it is night
// the quiet street of the café toward evening: the sun low ahead of us on the left, the shade of the houses lies right across the road, and where a gap is it comes through
const LATE = [{ ...light.terrace[0], sun: { ...light.terrace[0].sun, colour: 0xffd6a0, k: 8.4, y: 18 }, hemi: 1.5, sky: 0xc2c2e0, con: 1.16, sat: 1.12, exposure: 0.98 }, { ...light.terrace[1], shade: [0.98, 0.93, 1.0] }];
// the moat an hour after sunset: the deck's own light, under a sky that is blue above and gold behind the towers; without this its clouds stood in magenta
const MOATDUSK = [{ ...MOATLIGHT[0], air: 0x6c7898, film: { ...MOATLIGHT[0].film, zen: 0x18366c, mid: 0x7490b0, hor: 0xffb878, squeeze: 1.2, lit: 0xf8b08c, sh: 0x4a6284 } }, MOATLIGHT[1]];
// the last evening goes on from place to place: gold over the ridge while the lane lies in shade and the hills turn blue-grey; then the sun is down and the first star out; blue hour in his city, every lamp on
const AFTERGLOW = [{ ...DUSKL, sun: { ...DUSKL.sun, colour: 0xff9450, k: 4.6 }, sky: 0x7488b8, ground: 0x5c5450, hemi: 0.84, air: 0x7c8ca8, film: { ...DUSKL.film, zen: 0x2e5c98, mid: 0xf2c89c, hor: 0xffcf88, squeeze: 1.65, far: 0x4c7098, foot: 0xa89ca8, lit: 0xffac78, sh: 0x686488, cum: 0.5, high: 0.85 } }, { ...light.magic[1], shade: [0.80, 0.86, 1.08], rim: [1, 0.68, 0.42], rimK: 1 }];
const FIRSTSTAR = [{ ...DAYHOURS[3][1], sun: { ...DUSKL.sun, colour: 0xc8a0b0, k: 1.2 }, sky: 0x6880b8, ground: 0x444a58, hemi: 0.98, air: 0x607498, film: { ...DAYHOURS[3][1].film, zen: 0x142a60, mid: 0x5c86b0, hor: 0xc890a0, star: 0.45, high: 0.8 } }, { ...light.magic[1], shade: [0.82, 0.90, 1.06] }];
const BLUE = [{ ...light.evening[0], sun: { ...light.evening[0].sun, colour: 0x98a0e0, k: 1.4 }, sky: 0x7c8cd0, air: 0x5c6494, top: 0x24347c, bloom: 0.72, film: { ...light.evening[0].film, zen: 0x122458, mid: 0x3c4c8c, hor: 0xc08094, lit: 0x84749c, sh: 0x2c3868, sunE: -0.05, star: 0.5 } }, light.evening[1]];
// where they build it: a bright, green day, as in the film's two pictures of it (the saw in the grass, the sunshade at the bus stop); no lamp burns
const SUNNY = [{ ...light.morning[0], sun: { ...light.morning[0].sun, colour: 0xffe8b8, k: 6.2, line: 4.2, x: 2, z: -31, y: 23 }, sky: 0x9cc0ee, ground: 0x7c9a54, hemi: 0.62, air: 0xb8dcea, fog: [240, 1300], con: 1.32, exposure: 0.98, sat: 1.18, film: { ...light.morning[0].film, zen: 0x2f74c0, mid: 0x6cb0e0, hor: 0xd6eef4, cum: 0.6 } }, light.morning[1]];
const HILL = 16;                                                            // every time the same town (seed)

export const PLACES = [
  // after the last lesson, an empty classroom, and the line on her exercise book: the last tap turns the page (lesson.js)
  place('lesson', T.LESSON, AFTER(T.LESSON, T.OUTSIDE), (W) => lesson(W, T.LESSON, T.OUTSIDE)),
  // the old gate among the cedars before her house, and a whole day over it: noon, evening, deep night, a step with every tap
  place('home', T.OUTSIDE, GATEDAY.keys, (W) => { W.rush(GATEDAY.wind); return gate(W, T.OUTSIDE, T.FIRST + 2, { k: GATEDAY.k }); }, { early: 1e-6 }),
  // the first time: he wakes up in her room and is her. Her little sister looks in at the door and says nothing
  place('hers', T.FIRST, [[T.FIRST, ...HERS]], (W) => hersRoom(W, T.FIRST, T.CITY), { early: 1 }),
  // and she, in him, stands in a street and puts her head back: from the night into the day, under the round beam
  place('city', T.CITY, [[T.CITY, ...CITYHOURS[0].slice(1)], ...CITYHOURS], crossing, { early: 1, inward: true, light: 0.5 }),
  // the train she takes is the wrong one
  place('commute', T.BACK, [[T.BACK, ...PLATFORM]], function* (W) { yield* station(W, T.BACK, T.NOTES + 2); stand(W, taki({ pose: 'stand' }), { b: 63.4, x: 0.60, foot: 0.75, face: 'here' }); }, { soil: true }),      // (under the name of the wrong stop, beyond the way: nearer to us he would walk across the line's head)
  // what they write to each other
  place('notes', T.NOTES, [[T.NOTES, ...NOTED]], function* (W) { const { at, RY } = yield* notes(W, T.NOTES, T.LAKE1);
    // at the end of the desk the two of them, as large as the picture is, he before his books, she before her paper doors: first she shouts, then he, then both
    // (upright the picture is narrow: smaller, and closer together)
    const she = mitsuha({ pose: 'phone', faces: ['shout', 'closed'] }), he = taki({ pose: 'phone', faces: ['shout', 'closed'] }), lay = held({ tall: null });
    const put = (o, s, ry, size, y) => { const q = at(T.LAKE1 + 10, s); o.scale.setScalar(size); o.position.set(q.x, y, q.z); o.userData.top = y; o.rotation.y = RY + Math.PI + ry; };
    for (const o of [she, he]) { W.add(o, 0, 0); o.visible = false;      // (as tall as a tower: they would look over the houses of the places before and after)
      o.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); }
    W.each(b => { const up = smooth((b - T.NOTES - 0.7) / 1.1) * smooth((T.LAKE1 - 0.8 - b) / 1.1); she.visible = he.visible = up > 0.001; const tall = innerHeight > innerWidth; if (lay.tall !== tall) { lay.tall = tall; if (tall) { put(she, 41, -0.2, 72, -84); put(he, 1, 0.05, 66, -84); } else { put(she, 64, -0.3, 100, -115); put(he, -5, -0.1, 90, -116); } }
      for (const o of [she, he]) o.position.y = o.userData.top - 75 * (1 - up);      // they come up from behind the desk, and duck again before the picture changes: the cut would go right through them
      if (b > 75 && b < 79.6 || b > 83.6) she.userData.face('shout'); else she.userData.face('calm', b); if (b > 79.6) he.userData.face('shout'); else he.userData.face('calm', b); }); }, { early: 1, soil: true }),
  // the refrain: a day by her lake, a day in his city, and again, quicker and quicker, till evening comes to both
  place('lake1', T.LAKE1, [[T.LAKE1, ...light.morning]], (W) => town(W, T.LAKE1, T.CITY1 + 2, { time: 'morning', seed: HILL, meadow: true }), { early: 1, inward: true }),
  place('city1', T.CITY1, [[T.CITY1, ...light.yard]], (W) => shinjuku(W, T.CITY1, T.LAKE2 + 2, { time: 'day', gate: 0.95 }), { early: 1, soil: true }),
  place('lake2', T.LAKE2, [[T.LAKE2, ...light.valley]], (W) => town(W, T.LAKE2, T.CITY2 + 2, { time: 'dusk', seed: HILL, meadow: true, where: -66 }), { early: 1, inward: true }),
  place('city2', T.CITY2, [[T.CITY2, ...light.cityDusk]], (W) => shinjuku(W, T.CITY2, T.GYM + 2, { time: 'night', gate: 0.95 }), { early: 1, soil: true }),
  // ---- each in the other's life. He plays ball in her gymnasium, and the girls look round
  place('gym', T.GYM, [[T.GYM, ...GYM]], (W) => gym(W, T.GYM, T.SERVE + 2, { until: T.SERVE - 1.6 }), { early: 1 }),
  // she, in him, carries plates; the elder colleague by the table looks round (trattoria.js: every tap lights a candle, every third the kitchen hands out a plate)
  place('serve', T.SERVE, [[T.SERVE, ...DINNER]], function* (W) { const H = yield* trattoria(W, T.SERVE, T.LOGS + 2); for (const [o, q] of [[taki({ pose: 'stand' }), H.taki], [person({ who: 'blouseF', pose: 'stand', a: 0xf4ead8, b: 0xc85a6a, hair: 'long' }), H.okudera]]) { o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: q.ry }); } }, { early: 1, inward: true }),
  // two cafés, the tables on the same spot in both (cafe.js): the one the village lacks, sawn by themselves; and the one he is taken to
  place('logs', T.LOGS, [[T.LOGS, ...SUNNY]], function* (W) { yield* cafelogs(W, T.LOGS, T.CLIMB + 2, { torii: false, time: 'morning' }); W.root.traverse((o) => { if (o.name === 'the café of logs') for (const q of o.children) if (q.name === 'lamps') q.visible = false; }); }, { early: 1, inward: true, glow: { lamp: 0 } }),
  // up through the red leaves, the cedars and the bare rocks to the rim of the crater (climb.js). At 151 the way comes out of the rock's shade, and the sun into the lens
  place('maples', T.CLIMB, [[T.CLIMB, ...hidden(MAPLES)], [150.2, ...hidden(MAPLES)], [151.2, ...MAPLES]], (W) => maples(W, T.CLIMB, T.CEDARS), { early: 1 }),
  place('cedars', T.CEDARS, [[T.CEDARS, ...CEDARS]], (W) => cedars(W, T.CEDARS, T.CORDS), { early: 1, inward: true }),
  place('cords', T.CORDS, [[T.CORDS, ...CORDS]], (W) => cords(W, T.CORDS, T.LEAF + 1.9), { early: 1, inward: true }),
  place('leaf', T.LEAF, [[T.LEAF, ...LEAF]], (W) => leaf(W, T.LEAF, T.RIM), { early: 1 }),
  place('rim', T.RIM, [[T.RIM, ...SUMMIT]], (W) => summit(W, T.RIM, T.BOWL + 1.9), { early: 1, inward: true, seam: 0 }),
  place('bowl', T.BOWL, [[T.BOWL, ...BOWL], [256.6, ...BOWL], [258.4, ...hidden(BOWL, 0.2)]], (W) => bowl(W, T.BOWL, T.CAFE + 1.9), { early: 1 }),
  place('cafe', T.CAFE - 0.1, [[T.CAFE - 0.1, ...LATE]], (W) => cafe(W, T.CAFE, T.SEW + 2), { glow: { lamp: 0.1, open: 0.4, lift: 1.12 }, early: 0.6, soil: true, gone: 0.6, seam: 0 }),
  // late at night she, in him, mends the colleague's skirt, and puts a hedgehog on it (sew.js)
  place('sew', T.SEW, [[T.SEW, ...LAMP]], (W) => sew(W, T.SEW, T.MOON), { early: 1 }),
  place('moon', T.MOON, [[T.MOON, ...light.festival]], (W) => town(W, T.MOON, T.COMB + 2, { time: 'dusk', seed: HILL, where: -131 }), { early: 1, inward: true }),
  // the same glass in both mornings (glass.js): she and her red cord, he and his tie
  place('comb', T.COMB, [[T.COMB, ...PAPER]], (W) => glass(W, T.COMB, T.TIE, { who: 'her' }), { early: 1, soil: true }),
  place('tie', T.TIE, [[T.TIE, ...TILES]], (W) => glass(W, T.TIE, T.WAYI, { who: 'him' }), { early: 1 }),
  place('wayi', T.WAYI, [[T.WAYI, ...light.morning]], (W) => town(W, T.WAYI, T.WAYT + 2, { time: 'morning', seed: HILL, where: -72 }), { early: 1, inward: true }),
  place('wayt', T.WAYT, [[T.WAYT, ...STATIONSUMMER]], (W) => exit(W, T.WAYT, T.LAKED + 2, { place: 'sendagaya' }), { early: 1, soil: true, glow: { lamp: 0.1, open: 0.85, lift: 1.05 } }),
  place('laked', T.LAKED, LAKEDAY.keys, (W) => { W.rush(LAKEDAY.wind); return town(W, T.LAKED, T.CITYD + 2, { time: 'morning', seed: HILL, where: -90, bank: true, meadow: true, torii: false, evening: (b) => smooth((LAKEDAY.k(b) - 0.56) / 0.2) }); }, { early: 1, inward: true, glow: { lamp: (b) => smooth((LAKEDAY.k(b) - 0.56) / 0.2) } }),
  place('cityd', T.CITYD, dayKeys(...CITYDAY), (W) => shinjukuDay(W, T.CITYD, T.ROOF + 2, { from: CITYDAY[0], to: CITYDAY[1] }), { early: 1, soil: true, glow: { lamp: (b) => 0.08 + 0.92 * smooth(((b - CITYDAY[0]) / (CITYDAY[1] - CITYDAY[0]) - 0.66) / 0.18) } }),
  // his school, on the roof at noon: way(), because the slabs have no way of their own. The camera still stands where the day in the city began: the roof reaches back below it
  place('roof', T.ROOF, [[T.ROOF, ...light.lunch]], function* (W) { yield* schoolroof(W, T.ROOF, T.DUSKI + 2, { before: 62 }); way(W, T.ROOF - 1.2, T.DUSKI + 3, { kind: 'asphalt', half: 0.7, edge: 0x3c424c }); }, { early: 1, inward: true, back: 78 }),
  place('duski', T.DUSKI, [[T.DUSKI, ...LASTEVENING]], (W) => town(W, T.DUSKI, T.DUSKT + 2, { time: 'dusk', seed: HILL, where: 28 }), { early: 0.6, inward: true, rush: 12 }),
  place('duskt', T.DUSKT, [[T.DUSKT, ...hidden(light.magic)]], (W) => shibuya(W, T.DUSKT, T.HALLWAY + 2, { time: 'dusk', cross: 0.6 }), { early: 1, soil: true }),
  place('hallway', T.HALLWAY, [[T.HALLWAY, ...hidden(AFTERGLOW)]], (W) => town(W, T.HALLWAY, T.TRACKS + 2, { time: 'dusk', seed: HILL, where: 72, entire: true }), { early: 1, inward: true }),
  place('tracks', T.TRACKS, [[T.TRACKS, ...MOATDUSK]], (W) => moatdeck(W, T.TRACKS, T.HOMEWARD + 2), { early: 1, soil: true, gone: 0.6, glow: { open: 0.55, lift: 1.25 } }),
  // (past the steps of her own house: somebody has lit the lamp)
  place('homeward', T.HOMEWARD, [[T.HOMEWARD, ...FIRSTSTAR]], (W) => town(W, T.HOMEWARD, T.NIGHTT + 2, { time: 'dusk', seed: HILL, where: -200 }), { early: 0.6, inward: true, rush: 12 }),
  place('nightt', T.NIGHTT, [[T.NIGHTT, ...KEYAKILIGHT]], (W) => keyakizaka(W, T.NIGHTT, T.NIGHTI + 2), { early: 1, soil: true }),
  place('nighti', T.NIGHTI, [[T.NIGHTI, ...light.festival]], (W) => town(W, T.NIGHTI, T.LATET + 2, { time: 'night', seed: HILL, where: -78, torii: false }), { early: 1, inward: true }),
  place('latet', T.LATET, [[T.LATET, ...SOUTHLIGHT]], (W) => exit(W, T.LATET, T.SKY + 2, { place: 'south', time: 'night', hall: 60 }), { early: 1, soil: true, light: [0.55, 1] }),
  // two lit windows, his and hers, and over them two skies that become one (lastsky.js)
  place('sky', T.SKY, [[T.SKY, ...EVENING]], (W) => lastsky(W, T.SKY, T.STOP), { early: 1, inward: true, glow: { lamp: 2.2, lift: 1.1 } }),
];
PLACES.bake = BAKE;
