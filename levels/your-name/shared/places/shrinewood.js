// The grove round a shrine: old evergreen oaks, camphors and zelkovas whose crowns have closed over one another, low growth before their trunks. One looks down on it or walks
// beside it, so these are crowns with a body (models/broad.js, the coarse ones), each as large as the view of the way lets it be. At night lamps along its edge light it from below.
//
//   const lamps = yield* shrineWood(W, { L, H, b0, b1, from: (b, s) => 14, seed, deep: 32, lit: { colour, reach, k } })
//     L, H        the middle of the way (midline) and the height of the ground          deep   how many metres of it there are
//     from(b, s)  metres from the middle of the way where it begins, on the left (s -1) and on the right (s 1): behind a row of stalls, a wall, a path
//     lit         the lamps at its edge; without it there are none. They are given back: [[beat, W.lamp], ...], so that whoever puts out the lights can put out these too
import { broad, broads } from 'models/broad.js';
import { rng, lerp, TAU } from './land.js';

const KIND = [['oak', { height: 12.6, clump: 1.40, leaf: 2.3, clouds: 11, hue: 0.15 }], ['oak', { height: 14.2, wide: 7.3, bole: 0.22, clouds: 14, puff: 0.38, clump: 1.55, leaf: 2.5, hue: 0.27 }], ['keyaki', { height: 14.4, clump: 1.50, leaf: 2.3, hue: 0.33 }], ['oak', { height: 9.0, clump: 1.15, leaf: 1.9, clouds: 8, hue: 0.22 }]].map(([k, o]) => [k, { own: 0.16, bark: 0x6c706a, limbs: false, ...o }]);
const REACH = KIND.map(([k, o]) => o.wide ?? o.height * { oak: 0.44, keyaki: 0.50 }[k]);

export function* shrineWood(W, { L, H, b0, b1, from, seed = 7, deep = 32, before = 8, after = 8, lit = null, low = 140 }) {
  const r = rng(seed * 31 + 5), P = KIND.map(() => []), S = [[], []], put = [], bed = [], close = (x, z, R) => put.some(p => { const d = (p[2] + R) * 0.78; return Math.abs(p[0] - x) < d && Math.abs(p[1] - z) < d && Math.hypot(p[0] - x, p[1] - z) < d; });
  // ---- the crowns: the great ones first, then smaller ones into what they left open. None reaches over what stands before it, none comes before the way
  for (let i = 0; i < 2600; i++) { const b = lerp(b0 - before, b1 + after, r()), s = r() < 0.5 ? -1 : 1, great = i < 1300, j = great ? Math.floor(r() * 3) : r() < 0.6 ? 3 : 0, k0 = r(), f = from(b, s), d = deep * r() ** 1.25;
    for (const k of great ? [1.12, 0.92] : [0.95, 0.72, 0.52]) { const size = k * (0.92 + 0.16 * k0), R = REACH[j] * size, q = L.bank(b, s * (f + 0.95 * R + d)); if (L.off(q.x, q.z) < f + 0.85 * R || close(q.x, q.z, R)) continue; const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: 0.75 * R, H: KIND[j][1].height * size, y })) continue; put.push([q.x, q.z, R]); P[j].push([q.x, y - 0.25, q.z, r() * TAU, size]); break; } if (i % 160 === 159) yield; }
  P.forEach((l, j) => { if (l.length) broads(W, broad({ kind: KIND[j][0], seed: seed + j, coarse: true, ...KIND[j][1] }), l, { shadow: false, hard: false }); }); yield;
  // ---- before their trunks: aoki, camellias, azaleas, in heaps
  for (let i = 0; i < 1600 && bed.length < low; i++) { const b = lerp(b0 - 3, b1 + 3, r()), s = r() < 0.5 ? -1 : 1, k = 1.0 + 1.2 * r() ** 2, q = L.bank(b, s * (from(b, s) + 0.7 + 1.0 * k + 9 * r() ** 1.6)); if (L.off(q.x, q.z) < from(b, s) + 0.95 * k || bed.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < (p[2] + k) * 0.62)) continue; const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: 1.0 * k, H: 1.2 * k, y })) continue; bed.push([q.x, q.z, k]); S[i % 2].push([q.x, y - 0.08, q.z, r() * TAU, k]); if (i % 300 === 299) yield; }
  S.forEach((l, j) => { if (l.length) broads(W, broad({ kind: 'bush', seed: seed + j, coarse: true, limbs: false, clump: 0.44, leaf: 0.92, clouds: 6, hue: 0.20 + 0.12 * j, own: 0.16 }), l, { shadow: false, hard: false }); }); yield;
  if (!lit) return []; const all = []; for (const s of [-1, 1]) for (let b = b0 - 1; b < b1; b += 1.7) { const q = L.bank(b, s * (from(b, s) + 0.6)); all.push([b, W.lamp(q.x, q.z, { reach: 10, k: 0.9, colour: 0xffb45c, on: true, ...lit })]); } return all;
}
