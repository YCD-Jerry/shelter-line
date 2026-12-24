// Nowhere: the place between two chapters, after the light has gone out over everything. It is the ground the film's own
// titles stand on: pale blue above, white along the horizon, a breath of violet below. One light road runs through it; on
// both sides people stand, violet and still, who know nobody. A red cord runs along the road to the two of them:
// from her hair to his wrist, while they stand back to back; then it lets go. Chapter 4 begins in the same place: PALE is its light, pale() builds it.
//
//   keys: [[BLANK, ...PALE]]      yield* pale(W, b0, b1, { cord: { her, him, from, there, joined, till } })      b0, b1: from where to where it can be seen
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { midline, rng, TAU } from 'places/land.js';
import { way } from 'places/way.js';
import { crowd } from 'places/people.js';
import { ribbon } from 'places/cord.js';
import { clamp } from 'models/core.js';

const [HOME, HOMELOOK] = light.home, AIR = 0xfbf8ff;
export const PALE = [{ ...HOME, con: 1.04, aces: 1, sat: 1.06, sun: { colour: 0xfff8f4, k: 1.0, x: 16, y: 30, z: 26 }, sky: 0xeaf4ff, ground: 0xd9c6f0, hemi: 0.72, air: AIR, top: 0xcfe6f6, exposure: 1.6, bloom: 0.12, fog: [34, 150],
  film: { ...HOME.film, zen: 0x6fb2e0, mid: 0xb4daf2, squeeze: 2.2, hor: AIR, lit: 0xffffff, sh: 0xe6dcf4, sunC: 0x000000, cum: 0, high: 0, deck: 0, star: 0, disc: 0, flare: 0, column: 0, beams: 0 } }, { ...HOMELOOK, cloud: 0, leak: 0, pool: 0.1, shade: [0.9, 0.86, 1.1] }];

export function* pale(W, b0, b1, { cord = null } = {}) {
  const p = posAt((b0 + b1) / 2), L = midline(b0, b1, { w: 4 }), r = rng(47);
  const floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd6bcf2, roughness: 1 }), 0, 0, 0, false); floor.receiveShadow = true; floor.name = 'the pale ground'; W.add(floor, p.x, p.z, { y: -0.02 });
  way(W, b0, b1, { kind: 'asphalt', tint: 0xffffff, glow: 0.22 }); yield;
  // they stand in loose knots, further apart near the road; never one on it, never one in front of it
  const A = []; for (let i = 0; i < 900 && A.length < 240; i++) { const b = b0 - 2 + r() * (b1 - b0 + 14), s = (r() < 0.5 ? -1 : 1) * (8 + 40 * r() ** 1.2), q = L.bank(b, s); if (W.gap(q.x, q.z) < 6 || A.some(o => Math.hypot(o[0] - q.x, o[1] - q.z) < 1.5) || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6 })) continue; A.push([q.x, q.z, r() * TAU, 0, 0.95 + 0.1 * r()]); }
  const flat = new THREE.MeshLambertMaterial({ color: 0xffffff }); for (const o of crowd(W, A, { seed: 9, coats: [0xc6b6ee, 0xd2c2f4, 0xb9aee8, 0xdccdf6] })) { o.material = flat; o.customDepthMaterial = undefined; o.name = 'people who know nobody'; } yield;
  // the cord: it comes from the line, runs on beside the road, and goes to her hair and from there to his wrist, until it lets go
  if (cord) { const { her, him, from, there, joined, till } = cord, q = [], a = posAt(from), P0 = her.position, P1 = him.position, s0 = her.scale.x, s1 = him.scale.x, neck = [P0.x, 1.40 * s0, P0.z], n = 9;
    for (let i = 0; i < n; i++) { const t = i / n, x = a.x + 2 + (neck[0] - a.x - 2) * t, z = a.z + 3.2 + (neck[2] - a.z - 3.2) * t; q.push([x, 1.1 + (neck[1] - 1.1) * t * t + 0.9 * Math.sin(i * 1.7) * (1 - t) + 0.5, z + 1.3 * Math.sin(i * 2.1) * (1 - t)]); } q.push(neck);
    const w = [P1.x, 0.86 * s1, P1.z], mid = [(neck[0] + w[0]) / 2, Math.min(neck[1], w[1]) - 0.25 * s0, (neck[2] + w[2]) / 2], A = ribbon(q, { width: 0.2, sway: 0.3, name: 'the cord' }), B = ribbon([neck, [(neck[0] * 2 + mid[0]) / 3, (neck[1] + mid[1]) / 2, (neck[2] * 2 + mid[2]) / 3], mid, [(w[0] * 2 + mid[0]) / 3, (w[1] + mid[1]) / 2 - 0.1, (w[2] * 2 + mid[2]) / 3], w], { width: 0.14, sway: 0.12, name: 'the cord' });
    for (const o of [A, B]) { o.userData.hangs = 'from her hair to his wrist'; o.frustumCulled = false; W.add(o, 0, 0); } const nA = A.geometry.index.count, nB = B.geometry.index.count, part = (o, n, s, e) => { const m = 36; s = Math.floor(n * clamp(s) / m) * m; e = Math.floor(n * clamp(e) / m) * m; o.visible = e > s; o.geometry.setDrawRange(s, e - s); };
    W.each((b) => { part(A, nA, (b - from - 3) / (there - from), (b - from) / (there - from) + 0.12); part(B, nB, (b - till) / 2.6, (b - there) / (joined - there)); }); }
  yield;
}
