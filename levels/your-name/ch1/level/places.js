// The places, in the order of ../../SCRIPT.md: the film's opening titles, second by second. The city, the town and the rest stand
// in shared/ and are the same in every chapter; what only this chapter needs is beside this file.
//
// from: the beat its front reaches the line. keys: [beat, light, finish] (places/lights.js); a place may have several, the
// light goes over from one to the next.
import { falling } from './p_fall.js';
import { light } from 'places/lights.js';
import { comet } from 'places/comet.js';
import { roof } from './p_roof.js';
import { hill } from './p_hill.js';
import { wish } from './p_wish.js';
import { empty, white } from './p_void.js';
import { cityBelow, deck, lookout } from './p_city.js';
import { footbridge } from 'places/footbridge.js';
import { mist } from './p_mist.js';
import { miko } from './p_miko.js';
import { flight } from './p_flight.js';
import { shinjuku } from 'places/shinjuku.js';
import { hands } from './p_hands.js';
import { home } from './p_home.js';
import { door as gate } from 'places/door.js';
import { Color } from 'three';
import { smooth, corners } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { beside as loom, LOOM } from 'places/kumi.js';
import { way } from 'places/way.js';
import * as who from './people.js';
import { title } from './story.js';

// ---- the night of the comet: over the city violet and rose at the foot of the sky, over the hills blue-black
const F0 = light.festival[0].film;
const ROOFTOP = { ...light.cityNight[0], sun: { colour: 0x9fc4ff, k: 2.6, line: 3, x: 26, z: 14, y: 26 }, sky: 0x8ea0dc, ground: 0x5a5c86, hemi: 0.66, air: 0x4a4a78, exposure: 1.0, sat: 0.92, fog: [160, 900], film: { ...F0, zen: 0x101c30, mid: 0x22364f, hor: 0x60566e, lit: 0x26364a, sh: 0x0c1622, squeeze: 1.8, star: 0.8, cum: 0.55, high: 0.20, deck: 0.40 } };
// on the way down (fall.js): the stars; the last sun on a sea of cloud; under that sea it is dark, and between the two layers of cloud burns one
// last strip of the day; it goes out; the night over the lower one; the lake
const STARS = { ...ROOFTOP, exposure: 1.04, bloom: 0.6, fog: [1500, 5200], hemi: 0.5, sun: { ...ROOFTOP.sun, k: 1.0, x: 15.5, z: 29, y: 8 }, film: { ...ROOFTOP.film, zen: 0x080d18, mid: 0x10264e, hor: 0x3a70c0, lit: 0x5c86c4, sh: 0x1a2c54, squeeze: 1.2, sunE: -0.10, star: 1, cum: 0, high: 0.35, deck: 0 } };
const SUNSEA = { ...STARS, exposure: 1.06, film: { ...STARS.film, zen: 0x2458ac, mid: 0x4a86d6, hor: 0xffa868, lit: 0xffcf98, sh: 0x6c5a88, sunC: 0xffc888, sunE: 0.035, squeeze: 3.2, star: 0.25, disc: 1, flare: 1, column: 0.7, high: 0.6 } };
const UNDER = { ...STARS, exposure: 1.0, air: 0xa87860, top: 0x1c2a44, film: { ...STARS.film, zen: 0x16233a, mid: 0x4a4a5c, hor: 0xe07848, lit: 0xf0a078, sh: 0x2a3246, sunC: 0xffac58, sunE: -0.004, squeeze: 5, star: 0.1, high: 0.15, disc: 1.2, flare: 0.3, column: 0 } };
const BLUENIGHT = { ...STARS, exposure: 1.0, air: 0x2a3e54, film: { ...STARS.film, zen: 0x0e1a2c, mid: 0x1c3048, hor: 0x4a6078, lit: 0x7c94ac, sh: 0x202c3c, squeeze: 1.6, sunE: 0.3, star: 0.8, high: 0.3 }, sun: { ...STARS.sun, x: -10, z: 26, y: 24, k: 1.1 } };
const UNDER2 = { ...UNDER, film: { ...UNDER.film, hor: 0xd8683c, sunE: -0.014 } };
const LASTGLOW = { ...UNDER, air: 0x3a4a60, film: { ...UNDER.film, zen: 0x0e1a2e, mid: 0x303a50, hor: 0xb8603c, lit: 0xa87868, sh: 0x20293a, sunC: 0xb06038, sunE: -0.036, squeeze: 6, star: 0.5, disc: 0.4, flare: 0 } };
const LAKENIGHT = { ...BLUENIGHT, exposure: 1.0, air: 0x24405e, film: { ...BLUENIGHT.film, zen: 0x122438, mid: 0x1c3a58, hor: 0x35587a, lit: 0x86aace, sh: 0x263c58, squeeze: 1.4, star: 0.9, high: 0.35 } }, fallB = (t) => -40 + t / 0.7205;
const HILLNIGHT = { ...light.festival[0], sun: { colour: 0x9cc8ff, k: 2.7, line: 3, x: 24, z: 22, y: 26 }, hemi: 0.62, fog: [120, 700], film: { ...F0, zen: 0x0c1420, mid: 0x17273a, hor: 0x364b5e, lit: 0x4c667a, sh: 0x16232f, star: 1, cum: 0.72, high: 0.16, deck: 0 } };

// ---- the empty space: hardly a colour. The sky is white over violet, or blue over white; the floor is violet
const VOID = { ...light.noon[0], con: 1.1, sat: 1.12, sun: { colour: 0xfff4ee, k: 2.7, line: 3.0, x: -8, z: 14, y: 30 }, sky: 0xe4dcff, ground: 0xc0a4f0, hemi: 0.9, air: 0xd6bcfa, top: 0xf8f2ff, exposure: 1.8, aces: 0.95, bloom: 0.2, fog: [300, 1600], film: { ...light.noon[0].film, zen: 0xfff6fc, mid: 0xf0dcff, hor: 0xc4a4f6, lit: 0xffffff, sh: 0xc8bce0, sunC: 0x000000, sunE: 0.6, cum: 0, high: 0, deck: 0, star: 0, disc: 0, flare: 0, beams: 0, column: 0 } };
const VOIDF = { ...light.noon[1], shade: [0.90, 0.84, 1.14], rimK: 0.25, cloud: 0, leak: 0, pool: 0 };
const CORD = { ...VOID, film: { ...VOID.film, zen: 0x5f95cc, mid: 0xb4cfe8, hor: 0xf4eef8, squeeze: 1.5 } }, VIOLET = { ...VOID, film: { ...VOID.film, zen: 0xf6ecfa, mid: 0xdccbf0, hor: 0xb49cdc } };

// ---- Tokyo as the sun comes: slate blue, a rose edge; then the first ray; then the whole teal morning
const BEFORE = { ...light.cityDawn[0], exposure: 1.0, sun: { colour: 0xffc09a, k: 1.4, line: 3, x: 26, z: 22, y: 9 }, fog: [300, 1500], film: { ...light.cityDawn[0].film, zen: 0x223c58, mid: 0x587488, hor: 0xf0b08c, lit: 0xd8a08c, sh: 0x3a4a5c, squeeze: 3.0, sunE: 0.02, cum: 0.35, high: 0.5, deck: 0.2 } };
const FIRST = { ...BEFORE, exposure: 1.1, sun: { colour: 0xffd8a8, k: 4.2, line: 3, x: 26, z: 22, y: 10 }, film: { ...BEFORE.film, zen: 0x2f7490, mid: 0x74b8c4, hor: 0xffe0b4, lit: 0xffe8d0, sh: 0x5c8c9c, sunC: 0xffe0b0, sunE: 0.13, disc: 1, flare: 1, column: 0.4, star: 0, deck: 0.12, high: 0.5 } };
const TEAL = { ...light.morning[0], con: 1.24, sat: 1.25, exposure: 1.0, air: 0x4f9fb0, sky: 0x7cc8dc, ground: 0x2c6c7c, hemi: 0.8, sun: { colour: 0xfff2d4, k: 4.6, x: 24, z: 14, y: 22 }, fog: [420, 2200], film: { ...light.morning[0].film, zen: 0x1a6a8c, mid: 0x4cb0be, hor: 0xc8f0e4, sunE: 0.26, cum: 0.35, high: 0.5, flare: 0.5, disc: 0.6 } };

// ---- the shrine by night: one warm lamp from in front, everything behind her dark
const DANCE = { ...light.festival[0], con: 1.2, sat: 1.12, sun: { colour: 0xffe0a0, k: 4.6, line: 3.4, x: -16, z: -6, y: 18 }, sky: 0x6a6488, ground: 0x4a3626, hemi: 0.5, air: 0x181420, top: 0x0c0a14, exposure: 1.1, bloom: 0.7, fog: [40, 190], film: { ...F0, zen: 0x0a0e16, mid: 0x101a22, hor: 0x1a2a2c, star: 0.4, cum: 0, high: 0.1 } };
const BEAMS = { ...light.spring[0], exposure: 1.0, con: 1.3, fog: [300, 1500], leak: 0, bloom: 0.25, sun: { ...light.spring[0].sun, x: 6, z: 28, y: 36 }, film: { ...light.spring[0].film, zen: 0x1c6cb0, mid: 0x4a9ed4, hor: 0xb4dcf0, beams: 1, deck: 0.62, high: 0.2, cum: 0.35, sunE: 0.9, sunC: 0x807060 } };
// a lake at sunrise, before the mist is off it
const ROSE = { ...light.gold[0], con: 1.2, sun: { colour: 0xffb49a, k: 4.6, line: 0, x: 18, z: 26, y: 17 }, sky: 0xa4a4e0, ground: 0x8a6478, hemi: 0.75, air: 0xb898b8, exposure: 1.12, bloom: 0.5, sat: 1.2, fog: [90, 640], film: { ...light.twilight[0].film, column: 0, zen: 0x5a74a8, mid: 0x8088b4, hor: 0xb49ab4, lit: 0xffd0c0, sh: 0x78789c, sunC: 0xffb0a0, sunE: 0.3, cum: 0.3, high: 0.4, star: 0, disc: 0, flare: 0.4 } }, ROSEF = { ...light.twilight[1], rim: [1, 0.66, 0.7], rimK: 0.6 };
const BLUE = { ...light.noon[0], exposure: 1.08, sat: 1.16, fog: [200, 1100], sun: { colour: 0xfff4dc, k: 4.4, x: -16, z: 10, y: 24 }, film: { ...light.noon[0].film, zen: 0x0f5cb8, mid: 0x3a92e0, hor: 0xa8dcf4, cum: 0.7, high: 0.42, deck: 0, flare: 0.2 } };

const HIGHNOON = { ...light.noon[0], sun: { ...light.noon[0].sun, x: 0, z: -32, y: 25 }, exposure: 1.08, sat: 1.14, fog: [500, 2400], film: { ...light.noon[0].film, zen: 0x1c5cb0, mid: 0x5a9cd8, hor: 0xd0e8f4, cum: 0.45, high: 0.75, deck: 0.35 } };
const HAND = { ...light.noon[0], sat: 0.9, exposure: 1.06, sun: { colour: 0xfff2d8, k: 4.6, x: -20, z: -4, y: 26 } }, PINK = { ...VOID, film: { ...VOID.film, zen: 0xffffff, mid: 0xfffafe, hor: 0xf8dcf8 } };

// ---- after the song, one floor to the door: her evening, the night, the sun coming up behind the paper
const FINISH = light.room[1], WARM = { ...FINISH, shade: [1.06, 0.92, 0.76], shadeK: 0.8 };
const DARK = { ...light.room[0], sun: { colour: 0xffd2a8, k: 0.7, line: 2.4, x: -14, z: -22, y: 24 }, sky: 0x7488d0, ground: 0x4a4668, hemi: 0.42, air: 0x3c4878, film: { ...light.festival[0].film, star: 0.8 }, top: 0x141c3c, exposure: 0.96, sat: 1.05 };
const SUNUP = { ...DARK, sun: { ...DARK.sun, colour: 0xffd8a4, k: 1.8 }, sky: 0xc0b8d8, ground: 0x9a8066, hemi: 0.7, exposure: 1.12, sat: 1.12, film: { ...light.festival[0].film, zen: 0x1c3a80, mid: 0x6a78bc, hor: 0xf0b48c, lit: 0xf0c4b0, sh: 0x5a669c, star: 0.15 } };
const EVE = { ...light.gold[0], sun: { colour: 0xff9a58, k: 5.2, line: 3, x: 13, z: 28, y: 7 }, sky: 0xb8a0d8, ground: 0x8a5a48, hemi: 0.55, exposure: 1.02, film: { ...light.twilight[0].film, beams: 0.35 } };
// the sun going down straight ahead, over the round lake; and the red that stays when it has gone
const SUNDOWN = { ...light.twilight[0], sun: { colour: 0xff9a58, k: 5.0, line: 3.4, x: 32, z: 7, y: 12 }, sky: 0x8796b4, ground: 0x7a5f4c, hemi: 0.72, air: 0xe6b288, exposure: 1.10, bloom: 0.5, sat: 1.06, fog: [120, 1500], film: { ...light.twilight[0].film, zen: 0x25406a, mid: 0x7f8f9c, hor: 0xffc080, lit: 0xffb888, sh: 0x5c6276, sunC: 0xffa050, sunE: 0.075, cum: 0.45, high: 0.5, flare: 0.35, column: 0.3 } };
const EMBER = { ...SUNDOWN, sun: { ...SUNDOWN.sun, colour: 0xff7a50, k: 3.4 }, sky: 0x7280ac, hemi: 0.62, exposure: 1.0, film: { ...SUNDOWN.film, zen: 0x1c3052, mid: 0x66788c, hor: 0xffa066, lit: 0xf09c78, sh: 0x4a5268, sunE: 0.03, star: 0.3 } }, SUNDOWNF = { ...light.twilight[1], rim: [1, 0.68, 0.42], rimK: 0.7 };
// the door she stands before. (Every place has its own copy of the paper once the world is built: they are looked up then)
function nightfall(W, from, day) {
  const moon = new Color(0x7f9cf0), lit = new Color(0xffe2b8), dim = new Color(0x8494c8), white = new Color(0xfff6e4), i = W.places.indexOf(W.cur), beams = [], P = []; let paper = null;
  const look = () => { paper = new Map(); for (const c of W.root.children) if (c.userData.place === i) c.traverse(o => { const m = o.material; if (o.name === 'light shafts') beams.push(o); if (m && m.emissive && m.emissive.getHex() === 0xffe2b8) paper.set(m, m.emissiveIntensity); }); };
  W.each((b) => { if (b < from - 9) return; if (!paper) look(); const k = Math.min(1, 1 - smooth((b - from) / 3.4) + smooth((b - day) / 4.4));
    for (const [m, e] of paper) { m.emissive.copy(moon).lerp(lit, k); m.color.copy(dim).lerp(white, k); m.emissiveIntensity = 0.3 + (e - 0.3) * k; } for (const o of beams) o.visible = b < from - 1 || b > day + 1.5; });
}

// Whatever this makes is gone from beat b on: the last towers of a town would hang in the air over the new hills, and the town and
// the new place together are too much to draw
function* until(W, b, making) { const add = W.add, L = []; W.add = function (o, ...a) { L.push(o); return add.call(this, o, ...a); }; yield* making; delete W.add; W.each((at) => { for (const o of L) o.visible = at < b; }); }
export const PLACES = [
  { id: 'fall', from: -40, *build(W) { yield* falling(W); }, keys: [[0, STARS], [4.4, STARS], [7.4, SUNSEA], [9.7, SUNSEA], [10.3, UNDER], [13, UNDER2], [15.4, LASTGLOW], [17.8, BLUENIGHT], [18.8, LAKENIGHT]].map(([t, L]) => [fallB(t), L, light.cityNight[1]]) },
  { id: 'roof', from: -5.7, early: 0.3, *build(W) { who.onTheRoof(W); yield* roof(W, -4, 14, { door: 4.6 }); comet(W, { come: -40, split: 1, gone: 13.0, size: 1.35, head: [0.62, 0.20], drift: [-0.05, -0.01], dir: [0.55, 0.83] }); }, keys: [[-5.7, ROOFTOP, light.cityNight[1]]] },
  { id: 'hill', from: 14, early: true, *build(W) { who.onTheHill(W); yield* hill(W, 14, 43, { time: 'night' }); comet(W, { come: 18.4, split: 23.4, gone: 41.6, size: 1.6, head: [0.52, 0.24], drift: [-0.03, -0.02], dir: [0.72, 0.70] }); title(W, 36, 41); }, frontColour: 0x9fc8ff, keys: [[14, HILLNIGHT, light.festival[1]]] },
  { id: 'empty', from: 42.7, early: 1, *build(W) { who.lookingRound(W); who.backToBack(W); who.running(W); yield* empty(W, 42.7, 74.6, { crowd: [[43.5, 56.6], [72.6, 75]], room: 3.0 }); }, frontColour: 0xffffff, keys: [[42.7, VOID, VOIDF], [55.5, VOID, VOIDF], [58.5, CORD, VOIDF], [70, CORD, VOIDF], [72, VIOLET, VOIDF]] },
  { id: 'dawn', from: 74.6, early: 1, *build(W) { yield* deck(W, 74.6, 80.6); yield* cityBelow(W, lookout(74.6, 80.6), { seed: 6, tone: 0.9, lit: 0.22 }); }, frontColour: 0xffd0a8, keys: [[74.6, BEFORE, light.cityDawn[1]], [76, BEFORE, light.cityDawn[1]], [77.6, FIRST, light.cityDawn[1]], [80, TEAL, light.noon[1]]] },
  { id: 'bridge', from: 80.6, early: 1, *build(W) { yield* footbridge(W, 80.6, 88, { time: 'dusk' }); }, frontColour: 0xffc098, keys: [[80.6, ...light.bridgeDusk]] },
  { id: 'braid', from: 88, early: 0.8, *build(W) { way(W, 87.2, 97.6, { kind: 'light', half: 0.8, line: 0xffd9a0, glow: 0.3 }); const k = loom(W, 91.4, { from: -8.6, to: 6.4 }); k.traverse(o => { o.userData.big = true; }); const lit = stretch(W, 88, 94.4, { colour: 0xfff6dc, power: 0.8 }); yield; for (const q of corners(88, 94.4)) { W.onTap(q.beat, () => { lit.go(q); k.userData.react(); }); } }, frontColour: 0xffe8d0, keys: [[88, ...LOOM], [92.6, ...LOOM], [93.7, DANCE, light.festival[1]]] },
  { id: 'miko', from: 94.4, early: 0.9, *build(W) { who.dancing(W); yield* miko(W, 94.4, 101); }, frontColour: 0xffd890, keys: [[94.4, DANCE, light.festival[1]]] },
  { id: 'edge', from: 101, early: 1, *build(W) { const h = yield* hill(W, 101, 105.6, { time: 'night', crest: 104.6, seed: 5 }); who.small(W, h.P, h.H); comet(W, { come: 100.4, gone: 103.4, size: 0.9, head: [0.55, 0.30], drift: [0, 0], dir: [0.66, 0.75] }); }, frontColour: 0x9fc8ff, keys: [[101, HILLNIGHT, light.festival[1]]] },
  { id: 'beams', from: 105.6, early: 1, *build(W) { yield* deck(W, 105.6, 109.6, { ringC: 0xffc8d0 }); yield* until(W, 109.1, cityBelow(W, lookout(105.6, 109.6), { seed: 9, clusters: [[-0.26, 300, 3], [0.24, 290, 3], [-0.5, 430, 6], [0.02, 520, 7], [0.55, 430, 6]], iron: [0.06, 420] })); }, frontColour: 0xffe0e4, keys: [[105.6, BEAMS, { ...light.spring[1], leak: 0 }]] },
  { id: 'mist', from: 109.6, early: 1, *build(W) { yield* mist(W, 109.6, 113.6); }, frontColour: 0xffd0d8, keys: [[109.6, ROSE, ROSEF]] },
  { id: 'sky', from: 113.6, early: 1, *build(W) { const h = yield* hill(W, 113.6, 118.9, { time: 'day', seed: 7 }); who.oneSky(W, h.H); }, frontColour: 0xffffff, keys: [[113.6, BLUE, light.noon[1]]] },
  { id: 'years', from: 118.9, early: 1, *build(W) { who.years(W, 119.4, 130.4); yield* empty(W, 118.9, 130.7, { seed: 8 }); }, frontColour: 0xffffff, keys: [[118.9, VOID, VOIDF]] },
  { id: 'flight', from: 130.7, early: 1, *build(W) { who.leaving(W); yield* flight(W, 130.7, 144); }, frontColour: 0xffffff, keys: [[130.7, HIGHNOON, { ...light.noon[1], cloud: 0.35, leak: 0.03 }]] },
  { id: 'screens', from: 144, early: 1, *build(W) { who.reaching(W); yield* shinjuku(W, 144, 164, { time: 'day', gate: 0.24 }); }, frontColour: 0xffffff, keys: [[144, ...light.noon]] },
  { id: 'meadow', from: 149.6, early: 1, *build(W) { const h = yield* hill(W, 149.6, 154.6, { time: 'day', seed: 11 }); who.waving(W, h.H); }, frontColour: 0xffffff, keys: [[149.6, BLUE, light.noon[1]]] },
  { id: 'hands', from: 154.6, early: 0.8, *build(W) { yield* hands(W, 154.6, 160.4); }, frontColour: 0xffffff, keys: [[154.6, HAND, light.noon[1]]] },
  { id: 'apart', from: 160.4, early: 0.8, *build(W) { who.apart(W, 160.2, 179.9); yield* empty(W, 160.4, 179.7, { ground: 0xb49af6, far: 0xc9a6f4, seed: 12, dawn: [163, 179, 0xcfc6ff] }); }, frontColour: 0xffffff, keys: [[160.4, VIOLET, VOIDF], [170, VIOLET, VOIDF], [177, PINK, VOIDF], [178.8, PINK, VOIDF], [179.9, { ...PINK, exposure: 2.3 }, VOIDF]] },
  { id: 'wake', from: 180, early: 0.04, *build(W) { white(W, 179.98); yield* home(W, 180, 190, { look: [180, 190], rooms: [181, 186.4], seed: 3, slant: false }); }, frontColour: 0xfff0d0, keys: [[180, ...light.room], [183, ...light.room], [185.8, EVE, WARM]] },
  // the evening of the same day: at the head of the steps, under the gate, she calls her wish out over the lake
  { id: 'wish', from: 185.8, early: 0.04, *build(W) { yield* wish(W, 185.8, 194.6, { shout: 190.4 }); }, frontColour: 0xffd0a0, keys: [[185.8, SUNDOWN, SUNDOWNF], [190.6, SUNDOWN, SUNDOWNF], [194.6, EMBER, SUNDOWNF]] },
  { id: 'night', from: 194.6, early: 0.04, *build(W) { who.door(W); yield* home(W, 192, 206, { stand: [197.0, -5.2], rooms: [192, 197.2], seed: 3, slant: false }); gate(W, { at: 201.5, ahead: 2.4, kind: 'paper', glow: 200 }); nightfall(W, 184, 200); }, frontColour: 0x8090d0, keys: [[194.6, DARK, FINISH], [199.4, DARK, FINISH], [204, SUNUP, FINISH]] },
];
