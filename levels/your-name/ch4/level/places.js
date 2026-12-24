import * as THREE from 'three';
import { light } from 'places/lights.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { footbridge } from './bridge.js';
import { twin } from './twin.js';
import { trains } from 'places/cars.js';
import { library, READING } from './library.js';
import { school } from './school.js';
import { gates } from './gates.js';
import { TWO } from './two.js';
import { open, lowCity, lightTrees, lens } from './sky.js';
import { moat } from './moat.js';
import { carriage } from './carriage.js';
import { slope } from './slope.js';
import { terrace } from './terrace.js';
import { comet } from 'places/comet.js';
import { motes } from 'places/air.js';
import { tie } from './tie.js';
import { way } from 'places/way.js';
import { PALE, pale } from './pale.js';
import { midline, corners, ring } from 'places/land.js';
import { STOP, START } from 'engine/path.js';
// the footbridge: a clear winter evening. Deep blue with stars overhead, the sun low between the towers, mauve clouds torn over it
const [E, EF] = light.evening, dusk = [{ ...E, sun: { colour: 0xffb48a, k: 2.7, line: 3.6, x: 26, z: 22, y: 9 }, sky: 0x8aa0d8, ground: 0x5c5a78, hemi: 0.78, air: 0xb9a4b8, top: 0x3a5a90, exposure: 1.1, con: 1.22, fog: [90, 620], film: { ...E.film, zen: 0x15325c, mid: 0x3f78a8, hor: 0xffcf9c, lit: 0xf0a8a8, litK: 1.05, sh: 0x6c5c92, sunC: 0xffe2b0, squeeze: 1.15, sunE: 0.045, cum: 0.12, high: 0.3, star: 0.9, disc: 1, flare: 0.9 } }, EF];

// It opens where chapter 3 ends: the pale ground of the film's opening titles (pale.js is chapter 3's own file, a copy). The line,
// the way and the horizon are plain to see from the first beat; then the city comes in over it (at 3) by the usual front
const rings = (W, b0, b1) => { for (const q of corners(b0 + 0.4, b1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffffff, power: 0.8, y: 0.05 }); W.onTap(q.beat, () => o.go()); } };

// a white morning along the moat: the sun low and gold behind the city, the sky blue between torn clouds, the shadows on the snow blue
const [N, NF] = light.winter, white = [{ ...N, con: 1.3, sat: 1.22, exposure: 1.0, sun: { ...N.sun, colour: 0xffdcae, k: 4.6 }, sky: 0x9cbcf0, ground: 0x7a84a4, hemi: 0.7, air: 0xdce6f6, top: 0x5a96dc, fog: [130, 760], film: { ...N.film, zen: 0x2a68b8, mid: 0x6aa8e4, hor: 0xffe2c0, lit: 0xfffaf2, sh: 0x8ba6d2, sunC: 0xffd49a, sunE: 0.24, cum: 0.6, high: 0.5 } }, { ...NF, cloud: 0 }];
// a clear night over the big station: dark indigo overhead, and along the roofs the dull rose the city itself throws up
const [C, CF] = light.cityNight, late = [{ ...C, sun: { ...C.sun, colour: 0xb4b8e6, k: 1.5 }, sky: 0x8a88b4, ground: 0x5c4c5c, hemi: 0.5, air: 0x54415f, top: 0x1a1c3c, exposure: 1.16, sat: 1.0, bloom: 0.7, fog: [90, 520], film: { ...C.film, zen: 0x10163a, mid: 0x2b2f66, hor: 0xb0788c, squeeze: 1.9, lit: 0x9a7894, sh: 0x34325c, star: 0.6, cum: 0.35, high: 0.34 } }, { ...CF, cloud: 0 }];
// the night of the comet: colder, a clear green-blue along the hills, the stars all out
const hush = [{ ...late[0], sun: { ...C.sun, colour: 0xa8c4f4, k: 1.9 }, sky: 0x7c94c8, ground: 0x4a5470, air: 0x2c4468, fog: [80, 440], film: { ...late[0].film, zen: 0x0b1734, mid: 0x1b3a66, hor: 0x5c93ac, squeeze: 1.5, lit: 0x7f9cc0, sh: 0x24385c, star: 1, cum: 0.3, high: 0.3 } }, late[1]];

// the end of that afternoon: the sun low over the city, exactly between the two of them
const [H, HF] = light.home, last = [{ ...H, con: 1.24, sun: { colour: 0xffc890, k: 5.0, line: 3, x: 29, z: -17, y: 9 }, sky: 0xb4b4e8, ground: 0x9a7c8c, hemi: 0.86, air: 0xffd8c0, top: 0x7aa4dc, exposure: 1.1, bloom: 0.5, film: { ...H.film, zen: 0x3a78c8, mid: 0x9ab8e8, hor: 0xffd2a4, lit: 0xffe4d4, sh: 0xb49cc8, sunC: 0xffd89c, sunE: 0.10, squeeze: 1.3, disc: 1, flare: 0.8, cum: 0.6, high: 0.55 } }, HF];

// two places meet in the middle of a street: the way goes on past the seam on both sides of it, so that it never ends in the picture
const on = (W, b0, b1) => { if (b0 > START) way(W, b0 - 2.5, b0, { kind: 'city', y: 0.03 }); if (b1 < STOP) way(W, b1, b1 + 6, { kind: 'city', y: 0.03 }); };
const [M, MF] = light.morning, ride = [{ ...M, exposure: 1.0, con: 1.36 }, MF];              // the morning of the two trains
// (what stands against a wall throws its shadow on that wall: nobody misses it, and it costs a second drawing of the thing)
const city = function* (W, b0, b1, time) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); yield* tokyo(W, b0, b1, { time, w: 2 }); on(W, b0, b1);
  W.scene.traverse(o => { if (!was.has(o) && /planter|vendingMachine/.test(o.name + (o.parent?.name || ''))) o.traverse(q => { q.castShadow = false; }); });
};

export const PLACES = [
  { id: 'pale', from: START, keys: [[START, ...PALE]], *build(W) { yield* pale(W, START, 10); rings(W, START, 3.4); } },
  { id: 'winter', from: 3, early: true, keys: [[3, ...PALE], [7, ...white]], *build(W) { yield* moat(W, 0, 28); TWO.moat(W); } },
  { id: 'bridge', from: 28, early: true, keys: [[28, ...white], [33, ...dusk]], *build(W) { yield* footbridge(W, 28, 48); TWO.bridge(W, 28, 48); } },
  { id: 'twin', from: 48, early: true, keys: [[48, ...light.spring], [53, ...light.spring], [56, ...light.morning], [59, ...light.morning], [62, ...light.gold], [65, ...light.gold], [68, ...light.winter]], *build(W) { yield* lens(W, open(W, twin(W, 48, 72), { b: [50, 56, 62, 68], half: 0.42, tall: 0.10, soft: 0.3 }), 48, 72); lowCity(W, 80, { from: 60, to: 360, n: 380, seed: 12, off: 14, wide: 0.5, stand: [[190, -34, 15, 52], [214, -12, 13, 38], [230, -60, 18, 46], [250, 20, 14, 60], [200, -90, 16, 34]] }); } },
  // where he looks for that town, evening after evening: the old papers in the reading room (library.js)
  { id: 'papers', from: 72, early: true, keys: [[72, ...READING], [87, ...READING]], *build(W) { yield* lens(W, library(W, 72, 90), 72, 90); } },
  // and what they say, in lamps, over a winter street at night (school.js)
  { id: 'comet', from: 90, early: true, keys: [[90, ...light.afterglow], [93.5, ...hush]], *build(W) {
    yield* open(W, lens(W, city(W, 90, 112, 'winter'), 90, 112), { b: [99, 103], tall: 0.05, row: [102, 118], side: 1 }); lowCity(W, 101, { n: 0, row: [102.5, 117], side: 1, seed: 8 }); motes(W, { colour: 0xffffff, seed: 9, size: 0.15, op: 0.95, drift: [1.6, -1.9, 0.6], n: 620, store: 1, add: false }); comet(W, { come: 98.6, split: 100, hit: 103, gone: 103.3, head: [0.62, 0.25], drift: [-0.02, -0.02], dir: [0.46, 0.88] }); yield* school(W, 90, 112, { leave: 90.5, first: 92, full: 102, hit: 103 });
  } },
  // the terrace over the tracks: he still does not know whom he is looking for. Three times there is a red cord in the crowd, and three times it is somebody else
  { id: 'night', from: 112, early: true, keys: [[112, ...hush], [117, ...late]], *build(W) { yield* terrace(W, 112, 148); TWO.terrace(W); } },
  { id: 'trains', from: 148, early: true, keys: [[148, ...ride], [170, ...ride], [175, ...light.spring]], *build(W) {
    // (once we are out of it nothing of the train is drawn any more: first the trees along the track, then the cars)
    const was = new Set(), late = []; W.scene.traverse(o => { was.add(o); }); const T = yield* carriage(W, trains(W, 148, 176, { see: 164, open: 172.6, part: 169 })); W.scene.traverse(o => { if (!was.has(o) && o.visible) late.push([o, /going by/.test(o.name) ? 176.5 : 181]); }); W.each((b) => { for (const [o, t] of late) o.visible = b < t && !(t < 180 && /mast/.test(o.name) && b > 160.5 && b < 167); });            // (no mast flies through the picture while the two look at each other)
    gates(W, 177, { from: 174.5 }); TWO.trains(W, T); } },
  { id: 'spring', from: 176, early: true, keys: [[176, ...light.spring]], *build(W) { yield* open(W, lens(W, lightTrees(W, city(W, 176, 200, 'spring'), 176, 200), 176, 200), { b: [178, 184], half: 0.8, tall: 0.03, row: [178.5, 214] }); lowCity(W, 180, { row: [178.5, 208], stand: [[150, -52, 21, 60], [168, 58, 13, 34], [176, 70, 14, 38], [230, 14, 12, 34], [240, -90, 18, 40], [210, -26, 13, 30]], round: [150, 36, 12.5, 60] }); TWO.light(W); } },
  { id: 'stairs', from: 200, early: true, keys: [[200, ...light.home], [222, ...light.home], [231, ...last]], *build(W) {
    let hill; yield* lens(W, lightTrees(W, (function* () { hill = yield* slope(W, stairs(W, 200, STOP, { time: 'spring', w: 2 }), 200, STOP); })(), 200, STOP), 200, STOP); on(W, 200, STOP);
const t = TWO.stairs(W, 200, STOP, hill); tie(W, t.hers, t.his, STOP + 8.5);
  } },
];
