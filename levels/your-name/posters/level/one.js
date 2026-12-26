// 1  梦灯笼. The night of the comet on still water. The two lines come in from both sides and stop short of each other; in the gap between them lies the light of the comet.
import * as THREE from 'three';
import { light } from 'places/lights.js';
import { comet } from 'places/comet.js';
import { water } from 'engine/water.js';
import { reflects } from 'engine/mirror.js';
import { makeRiverLantern } from 'models/japan.js';
import { rng } from 'places/land.js';
import { at, camera, trail, lineOf } from './set.js';

const F = light.festival[0].film;
const NIGHT = { ...light.festival[0], sun: { colour: 0xa8ccff, k: 2.4, line: 1.4, x: 10, z: 34, y: 22 }, exposure: 1.04, sat: 1.06, hemi: 0.55, fog: [900, 6000], film: { ...F, zen: 0x0b1628, mid: 0x15304c, hor: 0x3f6684, lit: 0x4a6a88, sh: 0x14243a, star: 1, cum: 0.8, high: 0.06, deck: 0, heapWide: 2.4, heapAt: 0.785, sunE: 0.3 } };
export const one = { id: 'one', light: [NIGHT, { ...light.festival[1] }], *build(W) {
  camera({ h: 7, back: 30, fov: 40, sky: 0.6 });
  for (const k of ['a', 'b']) lineOf(k).emissiveIntensity = 0.65;
  const m = at(600, 0), w = water(5000, 5000, { deep: 0x0c2a44, clear: 0.35, ripple: 0.014, mirror: 0.92, open: 1500, stars: 1.2, windy: 0.02 }); W.add(w, m.x, m.z);
  comet(W, { come: -30, split: 2, head: [0.80, 0.212], drift: [0, 0], dir: [0.91, 0.42], size: 1.0 }); yield;
  const lines = [trail(W, 'a', [-12, -19], 'RLRLR', [16, 4, 10, 5.5, 6]), trail(W, 'b', [-12, 20], 'LRLRL', [12, 3.5, 13, 6, 8])];
  // the lanterns: a river of light that comes from the horizon and goes by on both sides of the lines, close together where the current is, a few that have strayed
  const r = rng(4), lamps = [], clear = (f, o) => Math.abs(o) > 4 + 0.36 * Math.max(0, 26 - f) || f > 34;
  for (let i = 0, n = 0; n < 190 && i < 4000; i++) { const f = 2 + 210 * r() ** 1.35, side = r() < 0.5 ? -1 : 1, mid = side * (3.5 + 15 * Math.exp(-(((f - 16) / 34) ** 2)) + 3 * Math.sin(f / 21)), o = mid + (r() + r() + r() - 1.5) * (5 + f * 0.16) * (r() < 0.12 ? 3 : 1); if (!clear(f, o) || [0, 2.5].some((d) => Math.min(...lines.map((g) => g.userData.gap(f + d, o + d * o / (f + 30)))) < 2.2) || lamps.some((g) => Math.hypot(g.userData.f - f, g.userData.o - o) < 1.5)) continue;
    const g = makeRiverLantern({ light: true, seed: i }), p = at(f, o); Object.assign(g.userData, { f, o }); W.add(g, p.x, p.z, { ry: r() * 6, s: 0.55 + r() * 0.2 }); lamps.push(g); if (++n % 24 === 23) yield; }
  reflects(W, [...lamps, ...lines], -10, 60, 0.001, { ahead: 1, after: 1 });
} };
