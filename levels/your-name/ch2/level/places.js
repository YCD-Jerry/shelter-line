// Where chapter 2 goes, in the beats of the chart (STORY.md). The places themselves stand in shared/places/; here is only
// the order, the hour, and the red cord, which lies nowhere but on the way one has to go.
import * as THREE from 'three';
import { held } from 'models/core.js';
import { light } from 'places/lights.js';
import { home } from './p_home.js';
import { town } from 'places/town.js';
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
import { place } from './place.js';
import { door } from 'places/door.js';
import { smooth } from 'places/land.js';
// the last picture is the first one of chapter 3 (its level/apart.js, copied): clear, and far off a cloud with a red light in it
import { gate } from './gate.js';
import { lesson } from './lesson.js';
import { climb } from './climb.js';
import { cords, summit, bowl, CORDS, SUMMIT, BOWL } from './climb2.js';
import { ticks } from './ticks.js';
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

// chapter 1's last light: awake, the sun just up behind the paper (its level/places.js, SUNUP). K1: a beat of its song in beats of this one
const ROOM = light.room[0], SUNUP = { ...ROOM, sun: { colour: 0xffd8a4, k: 1.8, line: 2.4, x: -14, z: -22, y: 24 }, sky: 0xc0b8d8, ground: 0x9a8066, hemi: 0.7, air: 0x3c4878, top: 0x141c3c, exposure: 1.12, sat: 1.12, film: { ...light.festival[0].film, zen: 0x1c3a80, mid: 0x6a78bc, hor: 0xf0b48c, lit: 0xf0c4b0, sh: 0x5a669c, star: 0.15 } }, K1 = 8.226 / 7.571;
const PAPER = [{ ...light.room[0], fog: [200, 900], exposure: 1.05, sun: { ...light.room[0].sun, colour: 0xffe6c4, k: 3.4, x: -5, z: -22, y: 20 } }, light.room[1]];      // the desk: lamplight and morning at once
const TILES = [{ ...PAPER[0], sky: 0xd0e2f0, ground: 0x9ab0c0, hemi: 0.9, sun: { ...PAPER[0].sun, colour: 0xf4f6ff, k: 2.9 }, exposure: 1.0 }, { ...light.room[1], shade: [0.86, 0.94, 1.08], pool: 0 }];      // a bathroom in a flat, daylight and white tiles
// one day over the gate: the sun behind our left shoulder, then low behind the wood on the right, then the moon
const DAYL = light.morning[0], DUSKL = light.magic[0], NIGHTL = light.festival[0], gateSun = (colour, k, x, z, y, line) => ({ colour, k, x, z, y, line });
const DAYHOURS = [
  [0, { ...DAYL, con: 1.2, sun: gateSun(0xfff0d0, 5.2, 4, -30, 30, 4.4), sky: 0xa4c4f4, ground: 0x6f7a5c, hemi: 0.85, fog: [220, 1500], film: { ...DAYL.film, zen: 0x1f62c0, mid: 0x4f9ce4, hor: 0xa8daf6, cum: 0.7, high: 0.3, sunE: 0.7, disc: 1, star: 0, flare: 0 } }, { ...light.morning[1], cloud: 0.3 }],
  [0.34, { ...DAYL, con: 1.2, sun: gateSun(0xffe4b4, 5.0, 24, -10, 24, 4.4), sky: 0xa4b8ec, ground: 0x7c765c, hemi: 0.8, fog: [220, 1500], film: { ...DAYL.film, zen: 0x2a66b8, mid: 0x6ea6dc, hor: 0xd4e2ec, cum: 0.8, high: 0.4, sunE: 0.4, disc: 1, star: 0, flare: 0 } }, { ...light.morning[1], cloud: 0.3 }],
  [0.58, { ...DUSKL, con: 1.14, sun: gateSun(0xff9464, 1.0, 30, 18, 12, 3.4), sky: 0x8cb0c0, ground: 0x46604c, hemi: 1.12, fog: [220, 1500], air: 0x9aa4b8, film: { ...DUSKL.film, zen: 0x9088bc, mid: 0xf0a8ac, hor: 0xffecb8, lit: 0xffc8a0, high: 0.75, sunE: 0.12, cum: 0.7, disc: 1, star: 0, flare: 0 } }, { ...light.magic[1], cloud: 0.2, rimK: 0.3, shade: [0.84, 0.94, 1.04] }],
  [0.74, { ...DUSKL, con: 1.14, sun: gateSun(0xc08098, 0.8, 30, 18, 14, 3.2), sky: 0x7890b8, ground: 0x46545c, hemi: 0.72, fog: [220, 1400], air: 0x6c7898, film: { ...DUSKL.film, zen: 0x3c4a80, mid: 0x8c7ca8, hor: 0xe8a49c, lit: 0xa87c98, sh: 0x4c4878, sunE: -0.04, cum: 0.6, disc: 0, star: 0.35, flare: 0 } }, { ...light.magic[1], cloud: 0, rimK: 0.25, shade: [0.84, 0.94, 1.06] }],
  [0.80, { ...NIGHTL, sun: gateSun(0xa8c0f0, 1.1, 4, -28, 30, 3), hemi: 0.8, sky: 0x7c90c8, ground: 0x3c465c, fog: [200, 1300], film: { ...NIGHTL.film, zen: 0x182a4c, mid: 0x34487a, hor: 0x64688c, star: 0.8, cum: 0.6 } }, { ...light.festival[1], cloud: 0 }],
  [1, { ...NIGHTL, sun: gateSun(0xa8c0f0, 2.0, 4, -28, 30, 3), hemi: 0.66, sky: 0x8494bc, ground: 0x46505c, exposure: 1.06, sat: 0.84, fog: [200, 1300], film: { ...NIGHTL.film, zen: 0x2a3648, mid: 0x3e4c60, hor: 0x586878, star: 1, cum: 0.6 } }, { ...light.festival[1], cloud: 0 }]];
const GATEDAY = ticks(T.OUTSIDE, T.FIRST - 0.9, { hours: DAYHOURS });
// the same day over the lake
// (seen from the water: the sun goes over behind us and sinks into the lake, so that its last light lies on the houses)
const OVERLAKE = [[-2, 26, 32, 5.0], [-14, 26, 25, 5.0], [-26, 20, 12, 3.4], [-28, 16, 8, 1.0], [-10, 26, 28, 1.3], [-10, 26, 28, 2.2]];
const LAKEDAY = ticks(T.LAKED, T.CITYD - 2.1, { hours: DAYHOURS.map(([k, a, b], i) => { const [x, z, y, s] = OVERLAKE[i]; return [k, { ...a, sun: { ...a.sun, x, z, y, k: s } }, b]; }) });
// the sun over the lake, on our right: it comes in by the doors and lies on the boards
const GYM = [{ ...light.noon[0], sun: { ...light.noon[0].sun, colour: 0xfff0d2, k: 5.6, x: -20, z: 24, y: 25 }, hemi: 1.1, sky: 0xdfe8f6, ground: 0xc09868, exposure: 1.04, bloom: 0.5 }, { ...light.room[1], pool: 0.2 }];
const EVENING = [{ ...NIGHTL, sun: gateSun(0xa8c0f0, 2.2, 2, -28, 26, 3), hemi: 0.75, sky: 0x8494c4, ground: 0x4c5068, exposure: 1.08, sat: 1.04, fog: [200, 1300], film: { ...NIGHTL.film, zen: 0x0b1834, mid: 0x182e58, hor: 0x3c5c88, star: 0, cum: 0, high: 0.15 } }, { ...light.festival[1], cloud: 0 }];      // the stars are lastsky.js's own
const LAMP = [{ ...PAPER[0], sun: { ...PAPER[0].sun, colour: 0xffcf8c, k: 5.0, x: -7, z: -14, y: 24 }, sky: 0x6a7cb0, ground: 0x5a4a50, hemi: 0.42, air: 0x20264a, top: 0x141a34, exposure: 1.12, sat: 1.1, bloom: 0.7 }, { ...light.room[1], pool: 0.2 }];      // one lamp over the work, the rest of the room dark
// the quiet street of the café toward evening: the sun low ahead of us on the left, the shade of the houses lies right across the road, and where a gap is it comes through
const LATE = [{ ...light.terrace[0], sun: { ...light.terrace[0].sun, colour: 0xffd6a0, k: 8.4, y: 18 }, hemi: 1.5, sky: 0xc2c2e0, con: 1.16, sat: 1.12, exposure: 0.98 }, { ...light.terrace[1], shade: [0.98, 0.93, 1.0] }];
// the last evening goes on from place to place: the sun is down and the first star out over her lane; blue hour in his city, every lamp on
const FIRSTSTAR = [{ ...DAYHOURS[3][1], sun: { ...DUSKL.sun, colour: 0xd890a0, k: 1.8 }, hemi: 0.86 }, light.magic[1]];
const BLUE = [{ ...light.evening[0], sun: { ...light.evening[0].sun, colour: 0x98a0e0, k: 1.4 }, sky: 0x7c8cd0, air: 0x5c6494, top: 0x24347c, bloom: 0.72, film: { ...light.evening[0].film, zen: 0x122458, mid: 0x3c4c8c, hor: 0xc08094, lit: 0x84749c, sh: 0x2c3868, sunE: -0.05, star: 0.5 } }, light.evening[1]];
const HILL = 16;                                                            // every time the same town (seed)

export const PLACES = [
  // the room chapter 1 ended in, the very same picture (its level/places.js, 'door'): she stands before the paper door, the sun behind
  // it. It slides open, and there is the morning
  place('house', T.OPEN, [[T.OPEN, SUNUP, light.room[1]]], function* (W) { const at = (b) => T.OPEN + (b - 201.5) * K1; yield* home(W, at(176), at(204.5), { stand: [at(195.6), -5.2], look: [at(184), at(193)], rooms: [181, 186.4, 191.8, 197.2].map(at), seed: 3, until: T.OPEN + 0.8 }); door(W, { at: T.OPEN, ahead: 2.4, kind: 'paper', open: T.OPEN, glow: -30 }); }),
  // after the last lesson, an empty classroom, and the line on her exercise book: the last tap turns the page (lesson.js)
  place('lesson', T.LESSON, [[T.LESSON, ...light.gold]], (W) => lesson(W, T.LESSON, T.OUTSIDE), { early: 1 }),
  // the old gate among the cedars before her house, and a whole day over it: noon, evening, deep night, a step with every tap
  place('home', T.OUTSIDE, GATEDAY.keys, (W) => { W.rush((b) => 420 * GATEDAY.k(b)); return gate(W, T.OUTSIDE, T.FIRST + 2, { k: GATEDAY.k }); }, { early: 1e-6 }),
  // the first time: he wakes up in her room and is her. Her little sister looks in at the door and says nothing
  place('hers', T.FIRST, [[T.FIRST, ...HERS]], (W) => hersRoom(W, T.FIRST, T.CITY), { early: 1 }),
  // and she, in him, stands in a street and puts her head back: from the night into the day, under the round beam
  place('city', T.CITY, [[T.CITY, ...CITYHOURS[0].slice(1)], ...CITYHOURS], crossing, { early: 1, inward: true, light: 0.5 }),
  // the train she takes is the wrong one
  place('commute', T.BACK, [[T.BACK, ...PLATFORM]], function* (W) { yield* station(W, T.BACK, T.NOTES + 2); stand(W, taki({ pose: 'stand' }), { b: 63.4, x: 0.60, foot: 0.75, face: 'here' }); }),      // (under the name of the wrong stop, beyond the way: nearer to us he would walk across the line's head)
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
      if (b > 75 && b < 79.6 || b > 83.6) she.userData.face('shout'); else she.userData.face('calm', b); if (b > 79.6) he.userData.face('shout'); else he.userData.face('calm', b); }); }, { early: 1 }),
  // the refrain: a day by her lake, a day in his city, and again, quicker and quicker, till evening comes to both
  place('lake1', T.LAKE1, [[T.LAKE1, ...light.morning]], (W) => town(W, T.LAKE1, T.CITY1 + 2, { time: 'morning', seed: HILL, meadow: true }), { early: 1 }),
  place('city1', T.CITY1, [[T.CITY1, ...light.yard]], (W) => shinjuku(W, T.CITY1, T.LAKE2 + 2, { time: 'day', gate: 0.95 }), { early: 1 }),
  place('lake2', T.LAKE2, [[T.LAKE2, ...light.twilight]], (W) => town(W, T.LAKE2, T.CITY2 + 2, { time: 'dusk', seed: HILL, meadow: true, where: -66 }), { early: 1 }),
  place('city2', T.CITY2, [[T.CITY2, ...light.cityDusk]], (W) => shinjuku(W, T.CITY2, T.GYM + 2, { time: 'night', gate: 0.95 }), { early: 1 }),
  // ---- each in the other's life. He plays ball in her gymnasium, and the girls look round
  place('gym', T.GYM, [[T.GYM, ...GYM]], (W) => gym(W, T.GYM, T.SERVE + 2, { until: T.SERVE - 1.6 }), { early: 1 }),
  // she, in him, carries plates; the elder colleague by the table looks round (trattoria.js: every tap lights a candle, every third the kitchen hands out a plate)
  place('serve', T.SERVE, [[T.SERVE, ...DINNER]], function* (W) { const H = yield* trattoria(W, T.SERVE, T.LOGS + 2); for (const [o, q] of [[taki({ pose: 'stand' }), H.taki], [person({ who: 'blouseF', pose: 'stand', a: 0xf4ead8, b: 0xc85a6a, hair: 'long' }), H.okudera]]) { o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: q.ry }); } }, { early: 1 }),
  // two cafés, the tables on the same spot in both (cafe.js): the one the village lacks, sawn by themselves; and the one he is taken to
  place('logs', T.LOGS, [[T.LOGS, ...light.gold]], (W) => cafelogs(W, T.LOGS, T.CLIMB + 2, { torii: false }), { early: 1, inward: true }),
  // up through the red leaves, the cedars and the bare rocks to the rim of the crater (climb.js)
  place('climb', T.CLIMB, [[T.CLIMB, ...light.morning]], (W) => climb(W, T.CLIMB, T.CORDS + 1.9), { early: 1 }),
  place('cords', T.CORDS, [[T.CORDS, ...CORDS]], (W) => cords(W, T.CORDS, T.LEAF + 1.9), { early: 1 }),
  place('leaf', T.LEAF, [[T.LEAF, ...light.morning]], (W) => climb(W, T.LEAF, T.RIM + 1.9), { early: 1 }),
  place('rim', T.RIM, [[T.RIM, ...SUMMIT]], (W) => summit(W, T.RIM, T.BOWL + 1.9), { early: 1 }),
  place('bowl', T.BOWL, [[T.BOWL, ...BOWL]], (W) => bowl(W, T.BOWL, T.CAFE + 1.9), { early: 1 }),
  place('cafe', T.CAFE - 0.1, [[T.CAFE - 0.1, ...LATE]], (W) => cafe(W, T.CAFE, T.SEW + 2), { early: 1 }),
  // late at night she, in him, mends the colleague's skirt, and puts a hedgehog on it (sew.js)
  place('sew', T.SEW, [[T.SEW, ...LAMP]], (W) => sew(W, T.SEW, T.MOON), { early: 1 }),
  place('moon', T.MOON, [[T.MOON, ...light.festival]], (W) => town(W, T.MOON, T.COMB + 2, { time: 'dusk', seed: HILL, where: -131 }), { early: 1 }),
  // the same glass in both mornings (glass.js): she and her red cord, he and his tie
  place('comb', T.COMB, [[T.COMB, ...PAPER]], (W) => glass(W, T.COMB, T.TIE, { who: 'her' }), { early: 1 }),
  place('tie', T.TIE, [[T.TIE, ...TILES]], (W) => glass(W, T.TIE, T.WAYI, { who: 'him' }), { early: 1 }),
  place('wayi', T.WAYI, [[T.WAYI, ...light.morning]], (W) => town(W, T.WAYI, T.WAYT + 2, { time: 'morning', seed: HILL, where: -72 }), { early: 1, inward: true }),
  place('wayt', T.WAYT, [[T.WAYT, ...light.exit]], (W) => exit(W, T.WAYT, T.LAKED + 2, { place: 'sendagaya' }), { early: 1 }),
  place('laked', T.LAKED, LAKEDAY.keys, (W) => { W.rush((b) => 420 * LAKEDAY.k(b)); return town(W, T.LAKED, T.CITYD + 2, { time: 'morning', seed: HILL, where: -90, bank: true, meadow: true, torii: false, evening: (b) => smooth((LAKEDAY.k(b) - 0.56) / 0.2) }); }, { early: 1 }),
  place('cityd', T.CITYD, dayKeys(...CITYDAY), (W) => shinjukuDay(W, T.CITYD, T.ROOF + 2, { from: CITYDAY[0], to: CITYDAY[1] }), { early: 1, inward: true }),
  // his school, on the roof at noon: way(), because the slabs have no way of their own. The camera still stands where the day in the city began: the roof reaches back below it
  place('roof', T.ROOF, [[T.ROOF, ...light.lunch]], function* (W) { yield* schoolroof(W, T.ROOF, T.DUSKI + 2, { before: 62 }); way(W, T.ROOF, T.DUSKI + 3, { kind: 'asphalt', half: 0.7 }); }, { early: 1, back: 78 }),
  place('duski', T.DUSKI, [[T.DUSKI, ...light.twilight]], (W) => town(W, T.DUSKI, T.DUSKT + 2, { time: 'dusk', seed: HILL, where: 28 }), { early: 1 }),
  place('duskt', T.DUSKT, [[T.DUSKT, ...light.magic]], (W) => shibuya(W, T.DUSKT, T.HALLWAY + 2, { time: 'dusk', cross: 0.6 }), { early: 1 }),
  place('hallway', T.HALLWAY, [[T.HALLWAY, ...light.magic]], (W) => town(W, T.HALLWAY, T.TRACKS + 2, { time: 'dusk', seed: HILL, where: 72 }), { early: 1 }),
  place('tracks', T.TRACKS, [[T.TRACKS, ...light.cityDusk]], (W) => shinjuku(W, T.TRACKS, T.HOMEWARD + 2, { time: 'dusk', gate: 0.95 }), { early: 1 }),
  // (past the steps of her own house: somebody has lit the lamp)
  place('homeward', T.HOMEWARD, [[T.HOMEWARD, ...FIRSTSTAR]], (W) => town(W, T.HOMEWARD, T.NIGHTT + 2, { time: 'dusk', seed: HILL, where: -200 }), { early: 1 }),
  place('nightt', T.NIGHTT, [[T.NIGHTT, ...BLUE]], (W) => shibuya(W, T.NIGHTT, T.NIGHTI + 2, { time: 'night', cross: 0.6 }), { early: 1 }),
  place('nighti', T.NIGHTI, [[T.NIGHTI, ...light.festival]], (W) => town(W, T.NIGHTI, T.LATET + 2, { time: 'night', seed: HILL, where: -20 }), { early: 1 }),
  place('latet', T.LATET, [[T.LATET, ...light.cityNight]], (W) => shinjuku(W, T.LATET, T.SKY + 2, { time: 'night', gate: 0.95 }), { early: 1 }),
  // two lit windows, his and hers, and over them two skies that become one (lastsky.js)
  place('sky', T.SKY, [[T.SKY, ...EVENING]], (W) => lastsky(W, T.SKY, T.STOP), { early: 1 }),
];
