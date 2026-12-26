// 2  前前前世. A summer noon, water to the horizon. A shrine gate stands in it; in the water, where the gate should stand upside down, stands the city. The line over the water is red, the one in the water blue.
import * as THREE from 'three';
import { light } from 'places/lights.js';
import { farwest } from 'places/farwest.js';
import { tokyoTower } from 'places/landmarks.js';
import { oldTorii } from 'places/oldgate.js';
import { ranges } from 'places/far.js';
import { water } from 'engine/water.js';
import { reflects } from 'engine/mirror.js';
import { at, camera, trail, RY, S } from './set.js';

const N = light.noon[0];
const DAY = { ...N, exposure: 1.06, fog: [1500, 9000], sun: { colour: 0xfff2d8, k: 4.4, line: 2, x: -20, z: 6, y: 24 }, film: { ...N.film, zen: 0x1552b4, mid: 0x4a9ae6, hor: 0xbfe2f4, cum: 0.9, high: 0.2, deck: 0, heapAt: S('ha', 1.6), heapWide: 2.4, flare: 0 } };
export const two = { id: 'two', light: [DAY, { ...light.noon[1], cloud: 0.3, leak: 0 }], *build(W) {
  camera({ h: 7, back: 30, fov: 40, sky: 0.6 });
  const m = at(600, 0), only = (o) => { o.visible = false; o.userData.double = true; return o; };
  W.add(water(5000, 5000, { deep: 0x1a5f8c, clear: 0.25, ripple: S('rip', 0.005), mirror: 0.95, open: 1500, windy: S('windy', 0) }), m.x, m.z);
  const g = at(S('gf', 36), 0); W.add(oldTorii({ height: 20, stout: 1.15, peel: 0.04, red: 0xe0452a, cap: 'black', glow: 0.12 }), g.x, g.z, { ry: RY + Math.PI }); yield;
  const o = at(-30, 0); ranges(W, o.x, o.z, 0, -9, [[2200, 120, 0.5, 2], [2600, 200, 0.34, 5], [3000, 290, 0.2, 9]]); yield;
  // the city, only in the water: the tower on the middle line, the high-rises of the west round it
  const C = yield* farwest(W, { x: o.x, z: o.z, a: Math.PI / 4 + S('ca', 0.02), d: S('d', 1000), y: 0, k: S('k', 1.05), wide: S('wide', 1.25), feet: !!S('feet', 0), lit: 0.1, air: 0.3 }); only(C.group);
  const t = at(S('td', 760), 0), T = new THREE.Group(); W.add(T, t.x, t.z, { ry: RY, s: S('ts', 0.66) }); only(T);
  { const s = S('fat', 0.9), a = tokyoTower({ lit: S('tl', 0.2), air: 0 }); for (const [x, z] of [[-s, -s], [s, -s], [-s, s], [s, s]]) { const o = a.clone(); o.position.set(x, 0, z); T.add(o); } }      // (its lattice is finer than the water can hold: four of it, a step apart)
  const way = [[-10, -15.5], 'RLRLRL', [25, 8.5, 9.5, 11, 12, 9]], red = trail(W, 'a', ...way, { y: 1.6 }), blue = only(trail(W, 'deep', ...way, { y: 1.6 }));
  reflects(W, [C.group, T, blue, W.sun, W.sun.target, W.hemi], -10, 60, 0.001, { ahead: 1, after: 1 });
} };
