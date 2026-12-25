// Nowhere: the place between two chapters, after the light has gone out over everything. It is the ground the film's own
// titles stand on: pale blue above, white along the horizon, a breath of violet below. One light road runs through it; on
// both sides people stand, violet and still, who know nobody. Beside the line hangs the cord in its figure of eight, and
// comes undone. Chapter 4 begins in the same place: PALE is its light, pale() builds it.
//
//   keys: [[BLANK, ...PALE]]      yield* pale(W, b0, b1, { cord: { from, till, takes } })      b0, b1: from where to where it can be seen
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { midline, rng, TAU, S2 } from 'places/land.js';
import { way } from 'places/way.js';
import { crowd } from 'places/people.js';
import { eight } from 'places/touches.js';

const [HOME, HOMELOOK] = light.home, AIR = 0xfbf8ff;
export const PALE = [{ ...HOME, con: 1.04, aces: 1, sat: 1.06, sun: { colour: 0xfff8f4, k: 1.0, x: 16, y: 30, z: 26 }, sky: 0xeaf4ff, ground: 0xd9c6f0, hemi: 0.72, air: AIR, top: 0xcfe6f6, exposure: 1.6, bloom: 0.12, fog: [34, 150],
  film: { ...HOME.film, zen: 0x6fb2e0, mid: 0xb4daf2, squeeze: 2.2, hor: AIR, lit: 0xffffff, sh: 0xe6dcf4, sunC: 0x000000, cum: 0, high: 0, deck: 0, star: 0, disc: 0, flare: 0, column: 0, beams: 0 } }, { ...HOMELOOK, cloud: 0, leak: 0, pool: 0.1, shade: [0.9, 0.86, 1.1] }];

export function* pale(W, b0, b1, { cord = null } = {}) {
  const p = posAt((b0 + b1) / 2), L = midline(b0, b1, { w: 4 }), r = rng(47);
  const floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd6bcf2, roughness: 1 }), 0, 0, 0, false); floor.receiveShadow = true; floor.name = 'the pale ground'; W.add(floor, p.x, p.z, { y: -0.02 });
  way(W, b0 - 1.2, b1, { kind: 'asphalt', tint: 0xffffff, glow: 0.22 }); yield;
  // they stand in loose knots, further apart near the road; never one on it, never one in front of it
  const A = []; for (let i = 0; i < 900 && A.length < 240; i++) { const b = b0 - 2 + r() * (b1 - b0 + 14), s = (r() < 0.5 ? -1 : 1) * (8 + 40 * r() ** 1.2), q = L.bank(b, s); if (W.gap(q.x, q.z) < 6 || A.some(o => Math.hypot(o[0] - q.x, o[1] - q.z) < 1.5) || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6 })) continue; A.push([q.x, q.z, r() * TAU, 0, 0.95 + 0.1 * r()]); }
  const flat = new THREE.MeshLambertMaterial({ color: 0xffffff }); for (const o of crowd(W, A, { seed: 9, coats: [0xc6b6ee, 0xd2c2f4, 0xb9aee8, 0xdccdf6] })) { o.material = flat; o.customDepthMaterial = undefined; o.name = 'people who know nobody'; } yield;
  if (cord) { const h0 = posAt(cord.from), had = new Set(W.root.children); eight(W, [h0.x + 2.4 * S2 + 1.2, 4.3, h0.z + 2.4 * S2], { size: 4.4, width: 0.11, ...cord });
    const mine = W.root.children.filter(o => !had.has(o)).map(o => [o, o.position.x]); W.each((b, dt, t, h) => { if (h && b > b0 && b < b1) for (const [o, x] of mine) o.position.x = x + h.x - h0.x; }); }
  yield;
}
