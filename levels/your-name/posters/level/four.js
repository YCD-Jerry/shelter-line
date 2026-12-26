// 4  没什么大不了. A spring morning after rain. From left and right the two lines come over the wet ground to the foot of the same stairs, and go up side by side.
import { light } from 'places/lights.js';
import { water } from 'engine/water.js';
import { reflects } from 'engine/mirror.js';
import { flurry } from 'places/petals.js';
import { hill } from './hill.js';
import { at, camera, trail, climb, S } from './set.js';

const N = light.spring[0];
const SPRING = { ...N, exposure: S('ex', 1.1), hemi: S('hemi', 1.1), fog: [1500, 9000], sun: { colour: 0xffeccc, k: S('sk', 5), line: 1.6, x: S('sx', -30), z: S('sz', 4), y: 22 }, film: { ...N.film, zen: 0x3f86d6, mid: 0x86bff0, hor: 0xf6dfe4, cum: 0.75, high: 0.3, deck: 0, heapAt: S('ha', 1.9), heapWide: 2.4, flare: 0 } };
export const four = { id: 'four', light: [SPRING, { ...light.spring[1], cloud: 0.2, leak: 0 }], *build(W) {
  camera({ h: 7, back: 30, fov: 40, sky: 0.6 });
  const m = at(600, 0); W.add(water(5000, 5000, { deep: 0x5b87a6, clear: 0.2, ripple: 0.006, mirror: 0.95, open: 1500, windy: 0 }), m.x, m.z);
  const trees = [[24, -16, 2.0], [25, 17, 2.1], [36, -16.5, 2.0], [38, 16.5, 1.9], [50, -15, 1.9], [52, 15.5, 2.0], [66, -13, 1.8], [68, 14, 1.8], [30, -26, 2.1], [33, 28, 2.0], [46, -29, 1.9], [44, 26, 1.9], [27, -40, 2.1], [30, 43, 2.1], [42, -45, 1.8], [44, 49, 1.8]];
  const M = yield* hill(W, { f: 20, w: 12, n: 48, half: 74, green: [0x6a9c50, 0x98c06a, 0x55884c], trees });
  const lines = [trail(W, 'a', [-10, -17], 'RLRLR', [14, 4.8, 10, 5.5, 8.1]), trail(W, 'b', [-10, 18], 'LRLRL', [11, 4.1, 13, 5.5, 8.8])], up = [3, 8, 8.5, 8, 8.5, 8, 8.5, 8, 6];
  lines.push(climb(W, 'a', [20, -1.6], 'LRLRLRLRL', up, M), climb(W, 'b', [20, 1.6], 'LRLRLRLRL', up, M));
  reflects(W, [...M.seen, ...lines, W.sun, W.sun.target, W.hemi], -10, 60, 0.001, { ahead: 1, after: 1 });
  flurry(W, { n: 700, wind: [-0.9, 0.5], size: 0.09, seed: S('ps', 6), box: [60, 16, 60] });
} };
