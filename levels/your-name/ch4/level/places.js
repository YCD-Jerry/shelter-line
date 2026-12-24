import * as THREE from 'three';
import { light } from 'places/lights.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { footbridge } from './bridge.js';
import { twin } from './twin.js';
import { trains } from './cars.js';
import { school } from './school.js';
import { open, lowCity, lightTrees } from './sky.js';
import { comet } from 'places/comet.js';
import { motes } from 'places/air.js';
import { tie } from './tie.js';
import { someone } from 'places/touches.js';
import { way } from 'places/way.js';
import { PALE, pale } from './pale.js';
import { midline, corners, ring } from 'places/land.js';
import { OTHERS } from 'engine/two.js';
import { posAt, STOP } from 'engine/path.js';
// the footbridge: a clear winter evening. Deep blue with stars overhead, the sun low between the towers, mauve clouds torn over it
const [E, EF] = light.evening, dusk = [{ ...E, sun: { colour: 0xffb48a, k: 2.7, line: 3.6, x: 26, z: 22, y: 9 }, sky: 0x8aa0d8, ground: 0x5c5a78, hemi: 0.78, air: 0xb9a4b8, top: 0x3a5a90, exposure: 1.1, con: 1.22, fog: [90, 620], film: { ...E.film, zen: 0x15325c, mid: 0x3f78a8, hor: 0xffcf9c, lit: 0xf0a8a8, litK: 1.05, sh: 0x6c5c92, sunC: 0xffe2b0, squeeze: 1.15, sunE: 0.045, cum: 0.12, high: 0.3, star: 0.9, disc: 1, flare: 0.9 } }, EF];

// It opens where chapter 3 ends: the pale ground of the film's opening titles (pale.js is chapter 3's own file, a copy). The line,
// the way and the horizon are plain to see from the first beat; then the city comes in over it (at 3) by the usual front
const rings = (W, b0, b1) => { for (const q of corners(b0 + 0.4, b1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffffff, power: 0.8, y: 0.05 }); W.onTap(q.beat, () => o.go()); } };

// two places meet in the middle of a street: the way goes on past the seam on both sides of it, so that it never ends in the picture
const on = (W, b0, b1) => { if (b0 > -4) way(W, b0 - 2.5, b0, { kind: 'city', y: 0.03 }); if (b1 < STOP) way(W, b1, b1 + 6, { kind: 'city', y: 0.03 }); };
const [M, MF] = light.morning, ride = [{ ...M, exposure: 1.0, con: 1.36 }, MF];              // the morning of the two trains
// (what stands against a wall throws its shadow on that wall: nobody misses it, and it costs a second drawing of the thing)
const city = function* (W, b0, b1, time) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); yield* tokyo(W, b0, b1, { time, w: 2 }); on(W, b0, b1);
  W.scene.traverse(o => { if (!was.has(o) && /planter|vendingMachine/.test(o.name + (o.parent?.name || ''))) o.traverse(q => { q.castShadow = false; }); });
};

export const PLACES = [
  { id: 'pale', from: -4, keys: [[-4, ...PALE]], *build(W) { yield* pale(W, -4, 10); rings(W, -4, 3.4); } },
  { id: 'winter', from: 3, early: true, keys: [[3, ...PALE], [7, ...light.winter]], build: (W) => city(W, -4, 28, 'winter') },
  { id: 'bridge', from: 28, early: true, keys: [[28, ...light.winter], [33, ...dusk]], build: (W) => footbridge(W, 28, 48) },
  { id: 'twin', from: 48, early: true, keys: [[48, ...light.spring], [53, ...light.spring], [56, ...light.morning], [59, ...light.morning], [62, ...light.gold], [65, ...light.gold], [68, ...light.winter]], build: (W) => twin(W, 48, 72) },
  // he keeps going back to the old papers about that town (school.js): evening, then night, and what they say in lamps
  { id: 'papers', from: 72, early: true, keys: [[72, ...light.evening], [77, ...light.evening], [83, ...light.afterglow], [90, ...light.cityNight]], *build(W) {
    yield* open(W, city(W, 72, 112, 'winter'), { b: [99, 103], tall: 0.05, row: [102, 118], side: 1 }); lowCity(W, 101, { n: 0, row: [102.5, 117], side: 1, seed: 8 }); motes(W, { colour: 0xffffff, seed: 9, size: 0.15, op: 0.95, drift: [1.6, -1.9, 0.6], n: 620, store: 1, add: false }); comet(W, { come: 98.6, split: 100, hit: 103, gone: 103.3, head: [0.62, 0.25], drift: [-0.02, -0.02], dir: [0.46, 0.88] }); yield* school(W, 72, 112, { leave: 78, first: 89, full: 102, hit: 103 });
  } },
  // and he still does not know whom he is looking for. Three times there is a red cord in the crowd, and three times it is somebody else
  { id: 'night', from: 112, early: true, keys: [[112, ...light.cityNight]], *build(W) {
    yield* city(W, 112, 148, 'night'); const L = midline(112, 148, { w: 2 }); for (const [b, r] of [[119, 9.7], [128, -9.7], [137, 9.7]]) { const q = L.bank(b, r); someone(W, q.x, q.z, q.ry, b - 1.5); W.lamp(q.x, q.z, { colour: 0xffd0a0, reach: 5, k: 1.1, on: true }); }
  } },
  { id: 'trains', from: 148, early: true, keys: [[148, ...ride], [170, ...ride], [175, ...light.spring]], build: (W) => trains(W, 148, 176, { see: 164, open: 172.6, part: 169 }) },
  { id: 'spring', from: 176, early: true, keys: [[176, ...light.spring]], *build(W) { yield* open(W, lightTrees(W, city(W, 176, 200, 'spring'), 176, 200), { b: [178, 184], half: 0.8, tall: 0.03, row: [178.5, 214] }); lowCity(W, 180, { row: [178.5, 208], stand: [[150, -52, 21, 60], [168, 58, 13, 34], [176, 70, 14, 38], [230, 14, 12, 34], [240, -90, 18, 40], [210, -26, 13, 30]], round: [150, 36, 12.5, 60] }); } },
  { id: 'stairs', from: 200, early: true, keys: [[200, ...light.spring], [220, ...light.home]], *build(W) {
    yield* lightTrees(W, stairs(W, 200, STOP, { time: 'spring', w: 2 }), 200, STOP); on(W, 200, STOP);
    const o = OTHERS[OTHERS.length - 1].pts, [p, q] = o.slice(-2), d = Math.hypot(q.x - p.x, q.z - p.z), blue = { x: q.x - (q.x - p.x) / d * 0.4, z: q.z - (q.z - p.z) / d * 0.4 };
    tie(W, posAt(STOP), blue, STOP + 3, { right: 3.9, up: 3.5, size: 3.2 });
  } },
];
