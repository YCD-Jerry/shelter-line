// Ferns, the floor of a cedar wood (the plants: models/undergrowth.js).
//   ferns(W, [[x, y, z, turn, size], ...], { dim: 0xb0b8b0 })          size 1: about 0.8 m high, 1.6 m across, in the world
import * as THREE from 'three';
import { fern, undergrowth } from 'models/undergrowth.js';
import { rng, TAU, lerp } from './land.js';
import { LIFE } from './size.js';
export function ferns(W, list, { dim = 0xffffff, name = 'ferns', shadow = false } = {}) {
  const kinds = [['lacy', 1, 0.24], ['sword', 2, 0.16], ['lacy', 3, 0.30], ['crown', 4, 0.26]].map(([kind, seed, hue]) => fern({ kind, seed, hue, old: 0 })), c = new THREE.Color(), D = new THREE.Color(dim).multiplyScalar(0.62);      // (by night, in the shade of the crowns)
  for (const im of undergrowth(W, kinds, list.map(([x, y, z, a, k]) => [x, y, z, a, k * 0.72 * LIFE]), { shadow })) { im.name = name; for (let i = 0; i < im.count; i++) im.setColorAt(i, c.copy(D).multiplyScalar(lerp(0.75, 1.2, ((i * 13) % 17) / 17))); }
}
// the floor between the trunks of forest.js: in drifts, thickest at the edge of the light, none on the way; free(x, z, r): false where somebody walks
export function fernFloor(W, { L, H }, b0, b1, { n = 14, seed = 3, from = 3.4, to = 17, sides = [-1, 1], free = () => true, dim } = {}) {
  const r = rng(seed * 31), list = []; for (let i = 0; i < n * (b1 - b0); i++) { const b = b0 + r() * (b1 - b0), s = sides[Math.floor(r() * sides.length)] * (from + (to - from) * r() ** 1.3), q = L.bank(b, s), k = 0.7 + 0.75 * r(); if (W.gap(q.x, q.z) < 1.7 + 0.9 * k || !free(q.x, q.z, 0.9 * k) || Math.sin(q.x * 0.31 + 1.7 * Math.sin(q.z * 0.23)) + 0.6 * Math.sin(q.z * 0.52) < -0.35 + 0.4 * r()) continue; list.push([q.x, H(q.x, q.z) - 0.03, q.z, r() * TAU, k]); }
  ferns(W, list, { dim }); return list.length;
}
