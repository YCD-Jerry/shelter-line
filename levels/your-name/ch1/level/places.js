// The places, in the order of ../../SCRIPT.md: the film's opening titles, second by second. The city, the town and the rest stand
// in shared/ and are the same in every chapter; what only this chapter needs is beside this file.
//
// from: the beat its front reaches the line. keys: [beat, light, finish] (places/lights.js); a place may have several, the
// light goes over from one to the next.
import { light } from 'places/lights.js';
import { comet } from 'places/comet.js';
import { roof } from './p_roof.js';
import { hill } from './p_hill.js';
import { empty, white } from './p_void.js';
import { cityBelow, deck, lookout } from './p_city.js';
import { footbridge } from 'places/footbridge.js';
import { mist } from './p_mist.js';
import { miko } from './p_miko.js';
import { flight } from './p_flight.js';
import { shinjuku } from 'places/shinjuku.js';
import { hands } from './p_hands.js';
import { daybreak, daybreakLight } from 'places/daybreak.js';
import { Color } from 'three';
import { smooth, corners } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { beside as loom, LOOM } from 'places/kumi.js';
import { way } from 'places/way.js';
import * as who from './people.js';
import { title } from './story.js';
import { fleece } from 'engine/clouds.js';
import { CHART } from 'engine/chart.js';
await fleece();      // (little clouds in rows over the lake and the roof: skies.js)

// ---- the night of the comet: over the city violet and rose at the foot of the sky, over the hills blue-black
const F0 = light.festival[0].film;
// one night over his roof, her hill and the change into the white: the same great cloud, and behind it, not seen from the roof, the moon
const SAME = { heapAt: 0.383, behind: 1, sunC: 0xbcd6f6, sunE: 0.30, sunX: 33.6, sunZ: 5.1 };
const ROOFTOP = { ...light.cityNight[0], sun: { colour: 0x9fc4ff, k: 2.6, line: 3, x: 26, z: 14, y: 26 }, sky: 0x8ea0dc, ground: 0x5a5c86, hemi: 0.66, air: 0x4a4a78, exposure: 1.0, sat: 0.92, fog: [160, 900], film: { ...F0, zen: 0x101c30, mid: 0x22364f, hor: 0x60566e, lit: 0x26364a, sh: 0x0c1622, squeeze: 1.8, star: 0.8, cum: 0.55, high: 0.10, deck: 0, fleece: 0.62, fleeceTo: 0.9, fleeceAt: [0.5, 0.5], fleeceC: 0x34527c, ...SAME } };      // (little clouds in rows, that take the light of the comet)
const HILLNIGHT = { ...light.festival[0], sun: { colour: 0x9cc8ff, k: 2.7, line: 3, x: 24, z: 22, y: 26 }, hemi: 0.62, fog: [120, 700], film: { ...F0, zen: 0x0c1420, mid: 0x17273a, hor: 0x364b5e, lit: 0x4c667a, sh: 0x16232f, star: 1, cum: 0.72, high: 0.16, deck: 0 } };
// the first night on the hill (14-43): one light, a moon behind the tallest cloud. Its rims, the heads of the grass, the flowers and one side of the way have their light from there
const MOONRISE = { ...HILLNIGHT, sun: { colour: 0xb4d2ff, k: 4.6, line: 0.1, x: 33.6, z: 5.1, y: 11 }, hemi: 0.50, film: { ...HILLNIGHT.film, zen: 0x0a1220, mid: 0x17283c, hor: 0x3a5268, lit: 0x5a748a, sh: 0x131e2a, ...SAME, disc: 0.8, cum: 1, high: 0.10, fleece: 0.42, fleeceTo: 0.15, fleeceAt: [0.5, 0.5], fleeceC: 0x90aecd } };
const MOONLIT = { ...light.festival[1], glade: 0.85, lift: 0.34 };

// ---- the empty space, twice: cold and early (each looks for the other), noon (the years go by)
const VOID = { ...light.noon[0], con: 1.1, sat: 1.12, sun: { colour: 0xfff4ee, k: 2.7, line: 3.0, x: -8, z: 14, y: 30 }, sky: 0xe4dcff, ground: 0xc0a4f0, hemi: 0.9, air: 0xd6bcfa, top: 0xf8f2ff, exposure: 1.8, aces: 0.95, bloom: 0.2, fog: [300, 1600], film: { ...light.noon[0].film, zen: 0xfff6fc, mid: 0xf0dcff, hor: 0xc4a4f6, lit: 0xffffff, sh: 0xc8bce0, sunC: 0x000000, sunE: 0.6, cum: 0, high: 0, deck: 0, star: 0, disc: 0, flare: 0, beams: 0, column: 0 } };
const VOIDF = { ...light.noon[1], shade: [0.90, 0.84, 1.14], rimK: 0.25, cloud: 0, leak: 0, pool: 0 };
// Their floor is a film of still water that shows the sky and the people, so the sky has colours and clouds to show. WET = false: the plain floor of before with the pale light that went with it, all in this one word
const WET = true, light3 = (o, dry, wet) => { const { exposure, ...film } = WET ? wet : dry; return { ...o, exposure, film: { ...o.film, ...film } }; };
const EARLY = light3({ ...VOID, sun: { ...VOID.sun, colour: 0xf4f2ff, k: 2.4 }, sky: 0xd4e2ff, ground: 0x8ca4dc, air: 0xb8ccf0 }, { exposure: 1.5, zen: 0x86a8d8, mid: 0xb4cdec, hor: 0xe6dcee }, { exposure: 1.16, zen: 0x2e5494, mid: 0x7098d0, hor: 0xecbcb8, lit: 0xffd8ca, sh: 0x8894c4, cum: 0.4, high: 0.4, heapWide: 1.0 });
const NOON = light3({ ...VOID, sun: { ...VOID.sun, colour: 0xfff6dc, k: 3.4 }, sky: 0xdcecff, ground: 0xe8d0a4, air: 0xf0ecdc }, { exposure: 1.5, zen: 0x1a66c8, mid: 0x5cacec, hor: 0xeef8fc, lit: 0xffffff, sh: 0xa4c4e8, cum: 0.45, high: 0.15 }, { exposure: 1.2, zen: 0x0e4ca4, mid: 0x3c8cdc, hor: 0xc2e2f4, lit: 0xffffff, sh: 0x8cb0dc, cum: 0.6, high: 0.3 });

// ---- Tokyo as the sun comes: slate blue, a rose edge; then the first ray; then the whole teal morning
const BEFORE = { ...light.cityDawn[0], exposure: 1.0, sun: { colour: 0xffc09a, k: 1.4, line: 3, x: 26, z: 22, y: 9 }, fog: [300, 1500], film: { ...light.cityDawn[0].film, zen: 0x223c58, mid: 0x587488, hor: 0xf0b08c, lit: 0xd8a08c, sh: 0x3a4a5c, squeeze: 3.0, sunE: 0.02, cum: 0.35, high: 0.5, deck: 0.2 } };
const FIRST = { ...BEFORE, exposure: 1.1, sun: { colour: 0xffd8a8, k: 4.2, line: 3, x: 26, z: 22, y: 10 }, film: { ...BEFORE.film, zen: 0x2f7490, mid: 0x74b8c4, hor: 0xffe0b4, lit: 0xffe8d0, sh: 0x5c8c9c, sunC: 0xffe0b0, sunE: 0.13, disc: 1, flare: 1, column: 0.4, star: 0, deck: 0.12, high: 0.5 } };
const TEAL = { ...light.morning[0], con: 1.24, sat: 1.25, exposure: 1.0, air: 0x4f9fb0, sky: 0x7cc8dc, ground: 0x2c6c7c, hemi: 0.8, sun: { colour: 0xfff2d4, k: 4.6, x: 24, z: 14, y: 22 }, fog: [420, 2200], film: { ...light.morning[0].film, zen: 0x1a6a8c, mid: 0x4cb0be, hor: 0xc8f0e4, sunE: 0.26, cum: 0.35, high: 0.5, flare: 0.5, disc: 0.6 } };

// ---- the shrine by night: one warm lamp from in front, everything behind her dark
const DANCE = { ...light.festival[0], con: 1.2, sat: 1.12, sun: { colour: 0xffe0a0, k: 4.6, line: 3.4, x: -16, z: -6, y: 18 }, sky: 0x6a6488, ground: 0x4a3626, hemi: 0.5, air: 0x181420, top: 0x0c0a14, exposure: 1.1, bloom: 0.7, fog: [40, 190], film: { ...F0, zen: 0x0a0e16, mid: 0x101a22, hor: 0x1a2a2c, star: 0.4, cum: 0, high: 0.1 } };
// the sun is up, the clouds are breaking, and its light falls through the gaps on Tokyo: from the left, a little in front, rose; between the bright patches the town lies in blue shade
const BEAMS = { ...light.spring[0], exposure: 1.0, con: 1.3, fog: [300, 1500], leak: 0, bloom: 0.25, sun: { ...light.spring[0].sun, colour: 0xffcda6, k: 5.6, x: 36.8, z: -4.5, y: 19.7 }, sky: 0xa4b6ee, ground: 0x8c7c90, hemi: 0.85, air: 0xe6c6cc, film: { ...light.spring[0].film, zen: 0x2560b4, mid: 0x78abe0, hor: 0xffd6c8, lit: 0xffe4cc, sh: 0x8d9ccc, beams: 1, flare: 0.5, deck: 0.62, high: 0.2, cum: 0.35, sunE: 0.469, sunC: 0xffb48c } };
// a lake at sunrise, before the mist is off it
const ROSE = { ...light.gold[0], con: 1.2, sun: { colour: 0xffb49a, k: 4.6, line: 0, x: 18, z: 26, y: 17 }, sky: 0xa4a4e0, ground: 0x8a6478, hemi: 0.75, air: 0xb898b8, exposure: 1.12, bloom: 0.5, sat: 1.2, fog: [90, 640], film: { ...light.twilight[0].film, column: 0, zen: 0x5a74a8, mid: 0x8088b4, hor: 0xb49ab4, lit: 0xffd0c0, sh: 0x78789c, sunC: 0xffb0a0, sunE: 0.3, cum: 0.3, high: 0.4, star: 0, disc: 0, flare: 0.4 } }, ROSEF = { ...light.twilight[1], rim: [1, 0.66, 0.7], rimK: 0.6 };
const BLUE = { ...light.noon[0], exposure: 1.08, sat: 1.16, fog: [200, 1100], sun: { colour: 0xfff4dc, k: 4.4, x: -16, z: 10, y: 24 }, film: { ...light.noon[0].film, zen: 0x0f5cb8, mid: 0x3a92e0, hor: 0xa8dcf4, cum: 0.7, high: 0.42, deck: 0, disc: 0, flare: 0.2 } };

// the summer hill again, years later: the afternoon is late, no tower of cloud but long feathers of it, the light comes along the grass from the left
const LATE = { ...BLUE, exposure: 1.06, sun: { colour: 0xffe2b0, k: 5.0, line: 3.4, x: -26, z: 24, y: 15 }, sky: 0xb4ccec, hemi: 0.95, film: { ...BLUE.film, zen: 0x2468b4, mid: 0x6cb0e0, hor: 0xe4f0ee, lit: 0xfff0d8, sh: 0xa0b4d8, cum: 0.3, heapAt: 0.2, high: 0.95 } };

// his roof in the forenoon, and the flight: the sun low on our left, a little behind us, so that every house has a bright side and a blue one; one great cloud over the middle of the town, else clear blue
const FORENOON = { ...light.noon[0], con: 1.22, sun: { colour: 0xffeacb, k: 5.2, line: 3.4, x: 13.5, z: -29, y: 18.5 }, sky: 0xa8c4f0, ground: 0x8a9484, hemi: 0.86, exposure: 1.06, sat: 1.14, fog: [500, 2400], film: { ...light.noon[0].film, zen: 0x1a58b0, mid: 0x5298da, hor: 0xcfe6f4, sh: 0x86a8d8, cum: 0.55, heapAt: 0.275, heapWide: 2, high: 0.22, deck: 0 } };
const HAND = { ...light.noon[0], sat: 0.9, exposure: 1.06, sun: { colour: 0xffe6bc, k: 5.2, x: -26, z: 26, y: 29 } };

// Whatever this makes is gone from beat b on: the last towers of a town would hang in the air over the new hills, and the town and
// the new place together are too much to draw
function* until(W, b, making) { const add = W.add, L = []; W.add = function (o, ...a) { L.push(o); return add.call(this, o, ...a); }; yield* making; delete W.add; W.each((at) => { for (const o of L) o.visible = at < b; }); }
export const PLACES = [
  { id: 'roof', from: -2, *build(W) { who.onTheRoof(W); yield* roof(W, 32, 50, { door: 40.6 }); comet(W, { come: -4, split: 37, gone: 49, size: 1.35, head: [0.62, 0.20], drift: [-0.05, -0.01], dir: [0.55, 0.83] }); }, keys: [[-2, ROOFTOP, light.cityNight[1]]] },
  { id: 'hill', from: 50, early: true, *build(W) { who.onTheHill(W); yield* hill(W, 50, 79, { time: 'night', moon: [33.6, 5.1] }); comet(W, { come: 54.4, split: 59.4, gone: 77.6, size: 1.6, head: [0.64, 0.33], drift: [-0.03, -0.02], dir: [0.72, 0.70] }); title(W, 72, 77); }, frontColour: 0x9fc8ff, keys: [[50, MOONRISE, MOONLIT]] },
  { id: 'empty', from: 78.7, early: 1, *build(W) { who.lookingRound(W); yield* empty(W, 78.7, 94.6, { ground: 0x8aa2e0, far: 0xb4c8f0, edge: 0x33407e, crowd: [[79.5, 95]], room: 3.0, wet: WET && { clear: 0.3, deep: 0x5a7cc4 } }); }, frontColour: 0xffffff, keys: [[78.7, { ...EARLY, film: { ...EARLY.film, ...SAME, sunC: 0x000000 } }, VOIDF], [91.5, EARLY, VOIDF]] },
  { id: 'dawn', from: 94.6, early: 1, *build(W) { yield* deck(W, 94.6, 100.6); yield* cityBelow(W, lookout(94.6, 100.6), { seed: 6, tone: 0.9, lit: 0.22 }); }, frontColour: 0xffd0a8, keys: [[94.6, BEFORE, light.cityDawn[1]], [96, BEFORE, light.cityDawn[1]], [97.6, FIRST, light.cityDawn[1]], [100, TEAL, light.noon[1]]] },
  { id: 'bridge', from: 100.6, early: 1, *build(W) { yield* footbridge(W, 100.6, 108, { time: 'dusk' }); }, frontColour: 0xffc098, keys: [[100.6, ...light.bridgeDusk]] },
  { id: 'braid', from: 108, early: 0.8, *build(W) { way(W, 107.2, 117.6, { kind: 'light', half: 0.8, line: 0xffd9a0, glow: 0.3 }); const k = loom(W, 111.4, { from: -8.6, to: 6.4, end: true }); k.traverse(o => { o.userData.big = true; }); const lit = stretch(W, 108, 114.4, { colour: 0xfff6dc, power: 0.8 }); yield; for (const q of corners(108, 114.4)) { W.onTap(q.beat, () => { lit.go(q); k.userData.react(); }); } }, frontColour: 0xffe8d0, keys: [[108, ...LOOM], [112.6, ...LOOM], [113.7, DANCE, light.festival[1]]] },
  { id: 'miko', from: 114.4, early: 0.9, *build(W) { who.dancing(W); yield* miko(W, 114.4, 121); }, frontColour: 0xffd890, keys: [[114.4, DANCE, light.festival[1]]] },
  { id: 'edge', from: 121, early: 1, *build(W) { const h = yield* hill(W, 121, 125.6, { time: 'night', crest: 124.6, seed: 5, moon: [33.6, 5.1] }); who.small(W, h.P, h.H); comet(W, { come: 120.4, gone: 123.4, size: 0.9, head: [0.55, 0.30], drift: [0, 0], dir: [0.66, 0.75] }); }, frontColour: 0x9fc8ff, keys: [[121, MOONRISE, MOONLIT]] },
  { id: 'beams', from: 125.6, early: 1, *build(W) { yield* deck(W, 125.6, 129.6, { ringC: 0xffc8d0 }); yield* until(W, 129.1, cityBelow(W, lookout(125.6, 129.6), { seed: 9, clouds: 0.86, gain: 2.6, air: 0.55 })); }, frontColour: 0, seam: 0, keys: [[125.6, BEAMS, { ...light.spring[1], leak: 0 }]] },
  { id: 'mist', from: 129.6, early: 1, *build(W) { yield* mist(W, 129.6, 133.6); }, frontColour: 0xffd0d8, keys: [[129.6, ROSE, ROSEF]] },
  { id: 'sky', from: 133.6, early: 0.7, *build(W) { const h = yield* hill(W, 133.6, 138.9, { time: 'day', seed: 7, broad: true }); who.oneSky(W, h.H); }, frontColour: 0xffffff, keys: [[133.6, BLUE, light.noon[1]]] },
  { id: 'years', from: 138.9, early: 1, *build(W) { who.years(W, 139.4, 150.4); yield* empty(W, 138.9, 150.7, { ground: 0xe6c288, far: 0xf8f0e0, edge: WET ? 0x1c4a7c : 0x6a4a2c, seed: 8, wet: WET && { clear: 0.3, deep: 0x2f7cc4 } }); }, frontColour: 0xffffff, keys: [[138.9, NOON, VOIDF]] },
  { id: 'flight', from: 150.7, early: 1, *build(W) { yield* flight(W, 150.7, 164, { who: who.leaving }); }, frontColour: 0xffffff, keys: [[150.7, FORENOON, { ...light.noon[1], cloud: 0.35, leak: 0.03 }]] },
  { id: 'screens', from: 163.5, early: 1e-9, *build(W) { yield* shinjuku(W, 164, 184, { time: 'day', gate: 0.24, puddles: 0.9, until: 170 }); }, frontColour: 0xffffff, keys: [[163.5, ...light.yard]] },
  { id: 'meadow', from: 169.6, early: 1, inward: true, soil: 0x7cb000, seam: 0, *build(W) { const h = yield* hill(W, 169.6, 174.6, { time: 'day', seed: 11, turn: 0.9 }); who.waving(W, h.H); }, frontColour: 0, keys: [[169.6, LATE, light.noon[1]]] },
  { id: 'hands', from: 174.6, early: 0.8, *build(W) { yield* hands(W, 174.6, 180.4); }, frontColour: 0xffffff, keys: [[174.6, HAND, light.noon[1]]] },
  // the song is over, she wakes: her paper doors, shut, and behind them the sun comes up. The line stops before them (chart.json stop_beat)
  { id: 'wake', from: 180, early: 1e-9, *build(W) { white(W, 179.98); yield* daybreak(W, { b: 183, dawn: [180, 185.4], seen: [180, 192] }); }, frontColour: 0xfff0d0, keys: [[180, ...daybreakLight(Math.PI / 2, 0)], [185.4, ...daybreakLight(Math.PI / 2, 1)]] },
];
