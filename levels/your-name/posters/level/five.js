// 5  The whole story in one picture, one sky from night down to the last gold: the comet and the lanterns of the first song, the city and the gate of the second, the evening of the third,
// the stairs and the cherry trees of the fourth. The two lines come from both sides, meet at the foot of the stairs and go up together.
import { light } from 'places/lights.js';
import { comet } from 'places/comet.js';
import { farwest } from 'places/farwest.js';
import { oldTorii } from 'places/oldgate.js';
import { ranges } from 'places/far.js';
import { flurry } from 'places/petals.js';
import { water } from 'engine/water.js';
import { reflects } from 'engine/mirror.js';
import { makeRiverLantern } from 'models/japan.js';
import { rng } from 'places/land.js';
import { hill } from './hill.js';
import { at, camera, trail, climb, lineOf, RY, S } from './set.js';

const F = light.festival[0].film, T = light.twilight[0];
const EVE = { ...light.festival[0], sun: { colour: 0xffc8a0, k: S('sk', 2.6), line: 1.4, x: S('sx', -8), z: S('sz', 24), y: 14 }, exposure: S('ex', 1.12), sat: 1.08, hemi: S('hemi', 1.0), sky: 0x8a9ae0, ground: 0x7a6478, fog: [1500, 9000],
  film: { ...F, zen: 0x060d2c, mid: 0x4a60b4, hor: 0xffae7c, lit: 0xffb8a4, sh: 0x55568e, sunC: 0xffb070, sunX: 10 * Math.cos(S('sa', 1.24)), sunZ: 10 * Math.sin(S('sa', 1.24)), sunE: S('se', 0.03), disc: 1, column: 0.25, star: 1, cum: 0.7, high: 0.15, deck: 0, heapWide: 2.4, heapAt: S('ha', 1.6) } };
export const five = { id: 'five', light: [EVE, { ...(S('lk', 0) ? light.twilight[1] : light.festival[1]) }], *build(W) {
  camera({ h: 9, back: 46, fov: 40, sky: 0.62 });
  for (const k of ['a', 'b']) lineOf(k).emissiveIntensity = 0.6;
  const m = at(600, 0); W.add(water(5000, 5000, { deep: 0x23386a, clear: 0.2, ripple: 0.007, mirror: 0.95, open: 1500, stars: 1, windy: 0.01 }), m.x, m.z);
  comet(W, { come: -30, split: 2, head: [S('ca', 0.65), S('ce', 0.285)], drift: [0, 0], dir: [-0.9, 0.44], size: 1 }); yield;
  const o = at(-46, 0); ranges(W, o.x, o.z, 0, -9, [[2200, 90, 0.5, 2], [2600, 150, 0.34, 5], [3000, 220, 0.2, 9]]); yield;
  const C = yield* farwest(W, { x: o.x, z: o.z, a: Math.PI / 4 + S('city', -0.40), d: 1500, y: 0, k: 1.0, wide: 0.8, feet: false, lit: 0.55, air: 0.5, tone: 0.5 });
  const M = yield* hill(W, { f: 22, w: 12, n: 48, half: S('half', 46), reach: 170, green: [0xb8d080, 0xdce490, 0x90b468], trees: [[25, -16.5, 2.0], [26, 17.5, 2.1], [38, -17, 2.0], [40, 17, 1.9], [52, -15.5, 1.9], [54, 16, 1.9], [66, -15, 1.8], [67, 15, 1.8], [31, -27, 2.0], [33, 28, 2.0], [46, -27, 1.8], [45, 27, 1.8]] });
  const p = at(M.end + 3, 0), G = oldTorii({ height: 13, stout: 1.15, peel: 0.04, red: 0xe0452a, cap: 'black', glow: 0.16 }); W.add(G, p.x, p.z, { y: M.y(M.end + 3, 0) - 0.4, ry: RY + Math.PI }); yield;
  const lines = [trail(W, 'a', [-17.5, -21], 'RLRLR', [21.7, 6, 12, 8.2, 8]), trail(W, 'b', [-17.5, 21], 'LRLRL', [19.5, 5, 15, 9.2, 7.2])], up = [3, 8, 8.5, 8, 8.5, 8, 8.5, 8, 6];
  lines.push(climb(W, 'a', [22, -1.6], 'LRLRLRLRL', up, M), climb(W, 'b', [22, 1.6], 'LRLRLRLRL', up, M));
  // the lanterns: two streams that come round the mound, thick at its shore and thin far out; none on a line
  const near = (f, q) => Math.min(...lines.slice(0, 2).map((g) => g.userData.gap(f, q))), r = rng(S('ls', 4)), lamps = [];
  for (let i = 0, n = 0; n < 260 && i < 20000; i++) { const f = -16 + 230 * r() ** 1.6, side = r() < 0.5 ? -1 : 1, q = side * ((f < 14 ? 8 + 34 * r() : 56 + 40 * r()) + 0.12 * Math.max(0, f)); if ([0, 2.5, 5].some((d) => near(f + d, q + d * q / (f + 46)) < 2.4) || lamps.some((g) => Math.hypot(g.userData.f - f, g.userData.q - q) < 1.6)) continue;
    const g = makeRiverLantern({ light: true, seed: i }), c = at(f, q); Object.assign(g.userData, { f, q }); W.add(g, c.x, c.z, { ry: r() * 6, s: 0.6 + r() * 0.2 }); lamps.push(g); if (++n % 24 === 23) yield; }
  reflects(W, [...M.seen, G, C.group, ...lines, ...lamps, W.sun, W.sun.target, W.hemi], -10, 60, 0.001, { ahead: 1, after: 1 });
  flurry(W, { n: 500, wind: [-0.9, 0.5], size: 0.09, seed: S('ps', 7), box: [70, 20, 70], light: 0.8 });
} };
