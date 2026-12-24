// The places, in the order the line runs through them (../STORY.md says what each is for). The town, the city, the crater and
// the rest stand in shared/ and are the same in every chapter; what only this chapter tells is in story.js.
//
// from: the beat its front reaches the line. keys: [beat, light, finish] (places/lights.js); a place may have several, the
// light goes over from one to the next.
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { station } from 'places/station.js';
import { crater } from 'places/crater.js';
import { rim } from 'places/rim.js';
import { comet } from 'places/comet.js';
import { room } from './p_room.js';
import { flight } from './p_flight.js';
import { cave } from './p_cave.js';
import { door } from './p_door.js';
import { CHART } from 'engine/chart.js';
import { wornLine, gone } from './story.js';

// awake, before sunrise: the paper is the only light; then the sun is on it
const DAWN = { ...light.room[0], sun: { colour: 0xffd2a8, k: 0.7, line: 2.4, x: -14, z: -22, y: 24 }, sky: 0x7488d0, ground: 0x4a4668, hemi: 0.42, air: 0x3c4878, exposure: 0.96, sat: 1.05 };
const SUNUP = { ...DAWN, sun: { ...DAWN.sun, colour: 0xffd8a4, k: 1.8 }, sky: 0xc0b8d8, ground: 0x9a8066, hemi: 0.7, exposure: 1.12, sat: 1.12 };

const FINISH = light.room[1];

// the ground a percent sign lies on stays free: nothing that looks for room of its own (lanterns, stalls, people) comes there
const free = (W, percent) => { const s = CHART.signs.find(q => q.percent === percent), p = W.side(s.at, s.forward, s.right), z = s.way === 'z'; (W.taken || (W.taken = [])).push({ ...p, c: 1, s: 0, hw: z ? 2.8 : 4.4, hd: z ? 4.4 : 2.8, H: 9, low: 0, place: W.cur }); };

export const PLACES = [
  { id: 'room', from: -4, build: room, keys: [[-4, ...light.room]] },
  { id: 'town', from: 16, early: true, build: (W) => town(W, 16, 32, { time: 'morning' }), frontColour: 0xfff4dc, keys: [[16, ...light.morning]] },
  { id: 'flight', from: 32, early: true, build: flight, frontColour: 0xffffff, keys: [[32, light.flight[0], { ...light.flight[1], cloud: 0.15 }]] },
  { id: 'tokyo', from: 40, early: true, build: (W) => tokyo(W, 40, 60, { time: 'rain' }), frontColour: 0xf0f8ff, keys: [[40, ...light.rain]] },
  { id: 'station', from: 60, early: 1, *build(W) { yield* station(W, 60, 72); wornLine(W, 61, 60, 72, { colour: 0x9fb4ff, overgrown: 0.36, op: 0.75, wide: 0.6 }); }, frontColour: 0xffc890, keys: [[60, ...light.evening]] },
  { id: 'crater', from: 72, early: true, *build(W) { yield* crater(W, 72, 88, { time: 'noon', mouth: true }); wornLine(W, 75, 73.2, 87, { colour: 0xe0543e, overgrown: 0.42, op: 0.9 }); }, frontColour: 0xfffbe8, keys: [[72, ...light.noon]] },
  { id: 'cave', from: 88, build: cave, frontColour: 0x6fe0e0, keys: [[88, ...light.cave], [94, ...light.cave], [98, ...light.fall], [100.6, ...light.fall], [102.6, ...light.waking]] },
  { id: 'rim', from: 104, early: 1, *build(W) { yield* rim(W, 104, 140, { tree: 118 }); gone(W); }, frontColour: 0xffc070, keys: [[104, ...light.gold], [110, ...light.gold], [118, ...light.twilight], [128, ...light.twilight], [132, ...light.afterglow], [136.7, ...light.hush]] },
  { id: 'night', from: 140, early: true, *build(W) { free(W, 80); yield* town(W, 140, 160, { time: 'festival' }); comet(W, { come: 140.2, split: 155.2, gone: 159.6 }); }, frontColour: 0x9fc8ff, keys: [[140, ...light.festival]] },        // (it comes apart, and that is all we see of it: chapter 3 has the rest)
  { id: 'after', from: 160, early: 1.1, build: (W) => stairs(W, 160, 176, { time: 'spring' }), frontColour: 0xffffff, keys: [[160, ...light.spring], [173, ...light.spring]] },
  { id: 'door', from: 176, early: 0.7, build: door, frontColour: 0xfff0d0, keys: [[176, DAWN, FINISH], [180.6, DAWN, FINISH], [184, SUNUP, FINISH]] },
];
