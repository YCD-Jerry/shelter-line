// The places, in the order the line runs through them (../STORY.md says what each is for). The town, the city, the crater and
// the rest stand in shared/ and are the same in every chapter; what only this chapter tells is in story.js.
//
// from: the beat its front reaches the line. keys: [beat, light, finish] (places/lights.js); a place may have several, the
// light goes over from one to the next.
import { Color } from 'three';
import { smooth } from 'places/land.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { station } from 'places/station.js';
import { crater } from 'places/crater.js';
import { rim } from 'places/rim.js';
import { comet } from 'places/comet.js';
import { bridge } from './p_bridge.js';
import { mist } from './p_mist.js';
import { cave, fall } from './p_cave.js';
import { home } from './p_home.js';
import { door as gate } from 'places/door.js';
import * as who from './people.js';
import { CHART } from 'engine/chart.js';
import { wornLine, gone } from './story.js';

// awake, before sunrise: the paper is the only light; then the sun is on it
const DARK = { ...light.room[0], sun: { colour: 0xffd2a8, k: 0.7, line: 2.4, x: -14, z: -22, y: 24 }, sky: 0x7488d0, ground: 0x4a4668, hemi: 0.42, air: 0x3c4878, film: { ...light.festival[0].film, star: 0.8 }, top: 0x141c3c, exposure: 0.96, sat: 1.05 };
const SUNUP = { ...DARK, sun: { ...DARK.sun, colour: 0xffd8a4, k: 1.8 }, sky: 0xc0b8d8, ground: 0x9a8066, hemi: 0.7, exposure: 1.12, sat: 1.12, film: { ...light.festival[0].film, zen: 0x1c3a80, mid: 0x6a78bc, hor: 0xf0b48c, lit: 0xf0c4b0, sh: 0x5a669c, star: 0.15 } };

// the title: sun through the paper, everything else in warm shade. It opens into the room's own morning as the doors slide
const PAPER = { ...light.room[0], sun: { ...light.room[0].sun, colour: 0xffd2a0, k: 6.2 }, sky: 0xe0ccb8, ground: 0x8a6a48, hemi: 0.5, exposure: 1.06, sat: 0.9 };
// a lake at sunrise, before the mist is off it
const ROSE = { ...light.gold[0], con: 1.2, sun: { colour: 0xffb49a, k: 3.8, line: 3, x: 18, z: 26, y: 17 }, sky: 0xb0a0e0, ground: 0x8a5a70, hemi: 0.72, air: 0x9480b0, exposure: 1.04, bloom: 0.6, sat: 1.14, fog: [70, 520], film: { ...light.twilight[0].film, zen: 0x5a62a8, mid: 0x9a86c0, hor: 0xeea0ac, lit: 0xf4b8c0, sh: 0x7a6eac, sunC: 0xff8a90, sunE: 0.4, cum: 0.35, high: 0.6, star: 0, disc: 0, flare: 0.7 } }, ROSEF = { ...light.twilight[1], rim: [1, 0.66, 0.7], rimK: 0.6 };
// Tokyo when the first stars are out and the sun is not quite gone
const DUSK = { ...light.evening[0], sun: { colour: 0xffa878, k: 2.8, line: 3.2, x: 25, z: 23, y: 8 }, film: { ...light.evening[0].film, zen: 0x0e3a66, mid: 0x2f6a9c, hor: 0xffb98a, lit: 0xf0a490, sh: 0x54648c, sunC: 0xffb060, squeeze: 2.8, cum: 0.12, high: 0.35, star: 1, disc: 1 } };
// her evening: the sun stands low over the lake, seen through the open doors
const EVE = { ...light.gold[0], sun: { colour: 0xff9a58, k: 5.2, line: 3, x: 13, z: 28, y: 7 }, sky: 0xb8a0d8, ground: 0x8a5a48, hemi: 0.55, exposure: 1.02, film: { ...light.twilight[0].film, beams: 0.35 } };
const FINISH = light.room[1], WARM = { ...FINISH, shade: [1.06, 0.92, 0.76], shadeK: 0.8 }, SOFT = { ...light.twilight[1], rimK: 0.22 };

// the ground a percent sign lies on stays free: nothing that looks for room of its own (lanterns, stalls, people) comes there
const free = (W, percent) => { const s = CHART.signs.find(q => q.percent === percent), p = W.side(s.at, s.forward, s.right), z = s.way === 'z'; (W.taken || (W.taken = [])).push({ ...p, c: 1, s: 0, hw: z ? 2.8 : 4.4, hd: z ? 4.4 : 2.8, H: 9, low: 0, place: W.cur }); };

// Her room by night: moonlight on the paper, no beams from the garden; then the day comes up behind all of it, last behind
// the door she stands before. (Every place has its own copy of the paper once the world is built: they are looked up then)
function nightfall(W, from, day) {
  const moon = new Color(0x7f9cf0), lit = new Color(0xffe2b8), dim = new Color(0x8494c8), white = new Color(0xfff6e4), i = W.places.indexOf(W.cur), beams = [], P = []; let paper = null;
  const look = () => { paper = new Map(); for (const c of W.root.children) if (c.userData.place === i) c.traverse(o => { const m = o.material; if (o.name === 'light shafts') beams.push(o); if (m && m.emissive && m.emissive.getHex() === 0xffe2b8) paper.set(m, m.emissiveIntensity); }); };
  W.each((b) => { if (b < from - 9) return; if (!paper) look(); const k = Math.min(1, 1 - smooth((b - from) / 3.4) + smooth((b - day) / 4.4));
    for (const [m, e] of paper) { m.emissive.copy(moon).lerp(lit, k); m.color.copy(dim).lerp(white, k); m.emissiveIntensity = 0.3 + (e - 0.3) * k; } for (const o of beams) o.visible = b < from - 1 || b > day + 1.5; });
}

// the rock and its tree are twice the size here: it is what one walks toward the whole way
function nearer(W, { C, rock }) { const k = 1.7, d = 11, h = 0.75; for (const o of W.root.children) if (o === rock || o.name === 'the tree in the water') { o.scale.multiplyScalar(k); o.position.x = C.x + d * Math.cos(h); o.position.z = C.z + d * Math.sin(h); } }

export const PLACES = [
  { id: 'room', from: -4, *build(W) { yield* home(W, -4, 16, { stand: [-3.4, 4.2], bed: [1.8, -6.2], rooms: [2.6, 7.2, 12] }); who.awake(W); }, keys: [[-4, PAPER, WARM], [-2.6, PAPER, WARM], [1.2, ...light.room]] },
  { id: 'town', from: 16, early: true, *build(W) { who.swap(W); yield* town(W, 16, 32, { time: 'morning' }); }, frontColour: 0xfff4dc, keys: [[16, ...light.morning]] },
  { id: 'mist', from: 32, early: true, build: mist, frontColour: 0xffd0d8, keys: [[32, ROSE, ROSEF]] },
  { id: 'tokyo', from: 40, early: true, *build(W) { who.passing(W); yield* tokyo(W, 40, 60, { time: 'rain', rail: false }); yield* bridge(W, 60.4); }, frontColour: 0xf0f8ff, keys: [[40, ...light.rain], [51, ...light.rain], [53.2, DUSK, light.evening[1]], [60, DUSK, light.evening[1]]] },
  { id: 'station', from: 60, early: 1, *build(W) { yield* station(W, 60, 72); wornLine(W, 61, 60, 72, { colour: 0x9fb4ff, overgrown: 0.36, op: 0.75, wide: 0.6 }); }, frontColour: 0xffc890, keys: [[60, ...light.evening]] },
  { id: 'crater', from: 72, early: true, *build(W) { const C = yield* crater(W, 72, 88, { time: 'noon', mouth: true, pond: 40 }); nearer(W, C); who.found(W, C.H); wornLine(W, 75, 73.2, 87, { colour: 0xe0543e, overgrown: 0.42, op: 0.9 }); }, frontColour: 0xfffbe8, keys: [[72, ...light.noon]] },
  { id: 'cave', from: 88, build: cave, frontColour: 0xffc98a, keys: [[88, ...light.cave]] },
  { id: 'fall', from: 96.4, early: 0.9, build: fall, frontColour: 0x9fd8ff, keys: [[96.4, ...light.fall], [101, ...light.fall], [103, ...light.waking]] },
  { id: 'rim', from: 104, early: 1, *build(W) { const R = yield* rim(W, 104, 140, { tree: 118 }); W.each((b) => { if (b < 103) R.sea.visible = false; }); who.dusk(W, R.H); gone(W); }, frontColour: 0xffc070, keys: [[104, ...light.gold], [110, ...light.gold], [118, ...light.twilight], [128, ...light.twilight], [132, ...light.afterglow], [136.7, ...light.hush]] },
  { id: 'night', from: 140, early: true, *build(W) { free(W, 80); who.festival(W); yield* town(W, 140, 160, { time: 'festival' }); comet(W, { come: 140.2, split: 154.4, gone: 158.7, size: 1.7, head: [0.42, 0.26], drift: [0.0, -0.02] }); }, frontColour: 0x9fc8ff, keys: [[140, ...light.festival]] },        // (it comes apart, and that is all we see of it: chapter 3 has the rest)
  { id: 'after', from: 160, early: 1.1, *build(W) { who.later(W); yield* stairs(W, 160, 176, { time: 'spring' }); }, frontColour: 0xffffff, keys: [[160, ...light.spring], [173, ...light.spring]] },
  { id: 'wake', from: 176, early: 0.7, *build(W) { yield* home(W, 176, 206, { stand: [195.6, -5.2], look: [184, 193], rooms: [181, 186.4, 191.8, 197.2], seed: 3, slant: false }); gate(W, { at: 201.5, ahead: 2.4, kind: 'paper', glow: 200 }); nightfall(W, 191.6, 200); who.door(W); }, frontColour: 0xfff0d0, keys: [[176, ...light.room], [183.5, ...light.room], [188, EVE, WARM], [191.4, EVE, WARM], [194.4, DARK, FINISH], [199.4, DARK, FINISH], [204, SUNUP, FINISH]] },
];
