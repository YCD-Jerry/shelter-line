// 3  火花. The last minute of the sun over the water. From both sides the two lines come up to one spot, right under the sun, and touch, once. (The sparks there: words.cjs)
import { light } from 'places/lights.js';
import { ranges } from 'places/far.js';
import { water } from 'engine/water.js';
import { reflects } from 'engine/mirror.js';
import { sow } from 'models/meadow.js';
import { LIFE } from 'places/size.js';
import { wave } from 'places/land.js';
import { at, back, camera, trail, lineOf, S } from './set.js';

const T = light.twilight[0];
const DUSK = { ...T, exposure: S('ex', 1.14), sat: S('sat', 1.3), fog: [1500, 9000], sun: { ...T.sun, x: 24, z: 24, y: 8, line: 0.8 }, film: { ...T.film, zen: 0x2a3f86, mid: 0x9a7cb0, hor: 0xff9668, lit: 0xffa884, sh: 0x6c5688, sunC: 0xffb060, sunE: 0.05, sunX: 24, sunZ: 24.35, disc: 1, column: 0.4, cum: 0.45, high: 0.6, deck: 0.2, star: 0.25 } };
export const three = { id: 'three', light: [DUSK, light.twilight[1]], *build(W) {
  camera({ h: 7, back: 30, fov: 40, sky: 0.6 });
  for (const k of ['a', 'b']) lineOf(k).emissiveIntensity = 0.8;
  const m = at(600, 0), o = at(-30, 0); W.add(water(5000, 5000, { deep: 0x5a3c70, clear: 0.2, ripple: S('rip', 0.016), glint: S('gl', 24), mirror: 0.95, open: 1500, windy: 0.01 }), m.x, m.z);
  ranges(W, o.x, o.z, 0, -9, [[2200, 60, 0.85, 2], [2600, 100, 0.6, 5], [3000, 150, 0.4, 9]]); yield;
  // silver grass on both shores, against the light
  const R = 60, c = at(10, 0), L = sow(W, { x0: c.x - R, z0: c.z - R, w: 2 * R, d: 2 * R, S: 1.5, season: 'autumn', kinds: ['tall'], flowers: null, reach: 200, size: LIFE * S('gs', 1.5), silk: [1.9, 1.15, 0.62], bright: 1.2, tone: (x, z, q) => q.setRGB(0.42, 0.26, 0.12), h: () => -0.15,
    keep: (x, z) => { const q = back(x, z), a = Math.abs(q.r), half = 0.647 * (q.f + 30); return q.f > -14 && q.f < 44 && a > half * (0.82 + 0.22 * wave(q.f, q.r, 0.16, 4)) - (q.r < 0 ? 1.5 : 0) && a < half + 6 ? 1 : 0; }, name: 'silver grass' }); yield;
  const lines = [trail(W, 'a', [-12, -19], 'RLRLR', [15, 4, 10, 5, 10.87]), trail(W, 'b', [-12, 19], 'LRLRL', [15, 4, 10, 5, 10.87])];
  reflects(W, [...lines, ...[L].flat(3).filter((q) => q && q.isObject3D), W.sun, W.sun.target, W.hemi], -10, 60, 0.001, { ahead: 1, after: 1 });
} };
