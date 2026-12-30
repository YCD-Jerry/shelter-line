// The grove round a shrine: great old cedars behind whatever stands along the way, evergreen oaks and zelkovas between and behind them, low growth before their trunks. One looks down on
// it or walks beside it, so these are trees with a body, each as large as the view of the way lets it be. At night lamps along its edge light the stems from below.
//
//   const lamps = yield* shrineWood(W, { L, H, b0, b1, from: (b, s) => 14, seed, deep: 32, lit: { colour, reach, k } })
//     L, H        the middle of the way (midline) and the height of the ground          deep   how many metres of it there are
//     from(b, s)  metres from the middle of the way where it begins, on the left (s -1) and on the right (s 1): behind a row of stalls, a wall, a path
//     top(b, s)   metres: no tree higher than that there (where something in the sky must be seen over them)
//     lit         the lamps at its edge; without it there are none. They are given back: [[beat, W.lamp], ...], so that whoever puts out the lights can put out these too
import { broad, broads } from 'models/broad.js';
import { oldCedar } from 'models/oldcedar.js';
import { sugi, conifers } from './conifers.js';
import { rng, lerp, TAU } from './land.js';

// The great cedars that were planted when the shrine was built: bare stems up to where a house would have its roof, then the dark. What burns below goes up their bark and is lost there.
const OLD = [[1, 27, 0.50, 0.60], [2, 30, 0.47, 0.74], [4, 24, 0.52, 0.52]].map(([seed, height, bole, girth]) => ({ seed, height, bole, girth, wide: 3.7, moss: 0.7, rich: 1.8, fine: 16 }));
// Between and behind them broad crowns, near ones leaf by leaf, those further back clump by clump
const KIND = [['oak', { height: 9.6, clouds: 12, hue: 0.17 }], ['keyaki', { height: 11.5, clouds: 14, hue: 0.33 }], ['oak', { height: 7.4, clouds: 9, hue: 0.24 }]].map(([k, o]) => [k, { own: 0.12, bark: 0x7c7e78, near: 13, ...o }]);
const FAR = [['oak', { height: 12.2, clump: 1.05, leaf: 1.7, clouds: 13, hue: 0.17 }], ['keyaki', { height: 13.8, clump: 1.10, leaf: 1.7, hue: 0.30 }]].map(([k, o]) => [k, { own: 0.14, bark: 0x6c706a, limbs: false, coarse: true, ...o }]);
const reach = ([k, o]) => o.height * { oak: 0.44, keyaki: 0.50 }[k];

export function* shrineWood(W, { L, H, b0, b1, from, seed = 7, deep = 32, before = 8, after = 8, lit = null, low = 170, top = () => 99 }) {
  const r = rng(seed * 31 + 5), C = OLD.map(() => []), P = KIND.map(() => []), F = FAR.map(() => []), B = [[], []], S = [[], []], put = [], bed = [], close = (x, z, R) => put.some(p => { const d = (p[2] + R) * 0.80; return Math.abs(p[0] - x) < d && Math.abs(p[1] - z) < d && Math.hypot(p[0] - x, p[1] - z) < d; });
  // ---- the old cedars: a loose row behind what stands before them, none as far off as the next. A stem may stand where a crown may not: one looks past it
  for (const s of [-1, 1]) for (let b = b0 - 4; b < b1 + before; b += 1.05 + 0.95 * r()) for (let t = 0; t < 7; t++) { const j = Math.floor(r() * 3), o = OLD[j], a = b + (r() - 0.5) * 0.9; if (o.height > top(a, s)) continue; const q = L.bank(a, s * (from(a, s) + 1.3 + 5.4 * r() ** 1.4 + 0.5 * t)), k = 0.88 + 0.2 * r(); if (L.off(q.x, q.z) < from(a, s) + 1.0 || close(q.x, q.z, 1.9)) continue;
    const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: 0.9 * k, H: o.height * k, y }) || !W.clear(q.x, q.z, { hw: 3.2 * k, H: o.height * k, y, low: o.height * o.bole * k - 1.6 })) continue; put.push([q.x, q.z, 1.9]); C[j].push([q.x, y - 0.1, q.z, r() * TAU, k]); break; }
  yield; C.forEach((l, j) => { if (l.length) conifers(W, oldCedar(OLD[j]), l, { shadow: false, hard: false }); }); yield;
  // ---- the crowns: near ones first, into what the cedars left open, then the dark behind. None reaches over what stands before it, none comes before the way
  for (let i = 0; i < 3000; i++) { const b = lerp(b0 - before, b1 + after, r()), s = r() < 0.5 ? -1 : 1, d = deep * r() ** 1.2, near = d < 9 || top(b, s) < 14, K = near ? KIND : FAR, j = Math.floor(r() * K.length), f = from(b, s), k0 = r();
    for (const k of [1.08, 0.9, 0.72]) { const size = k * (0.92 + 0.16 * k0), R = reach(K[j]) * size, q = L.bank(b, s * (f + 0.95 * R + d)); if (L.off(q.x, q.z) < f + 0.85 * R || close(q.x, q.z, R * 0.92)) continue; const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: 0.78 * R, H: K[j][1].height * size, y })) continue; put.push([q.x, q.z, R * 0.92]); (near ? P : F)[j].push([q.x, y - 0.25, q.z, r() * TAU, size]); break; } if (i % 160 === 159) yield; }
  for (const [K, Q] of [[KIND, P], [FAR, F]]) { Q.forEach((l, j) => { if (l.length) broads(W, broad({ kind: K[j][0], seed: seed + j, ...K[j][1] }), l, { shadow: false, hard: false }); }); yield; }
  // ---- further cedars among them, their tops over all the others: that is the line of the wood against the sky
  for (let i = 0; i < 700 && B[0].length + B[1].length < 60; i++) { const b = lerp(b0 - before, b1 + after + 4, r()), s = r() < 0.5 ? -1 : 1, q = L.bank(b, s * (from(b, s) + 8 + deep * r())), k = 0.8 + 0.35 * r(); if (24 * k > top(b, s) || L.off(q.x, q.z) < from(b, s) + 6 || put.some(p => p[3] && Math.hypot(p[0] - q.x, p[1] - q.z) < 4.6)) continue; const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: 2.4 * k, H: 24 * k, y })) continue; put.push([q.x, q.z, 1, 1]); B[i & 1].push([q.x, y, q.z, r() * TAU, k]); if (i % 100 === 99) yield; }
  B.forEach((l, j) => { if (l.length) conifers(W, sugi({ seed: 3 + j, height: 24, bole: 0.34, wide: 2.7, rich: 1.7, near: 20 }), l, { shadow: false, hard: false }); }); yield;
  // ---- before their trunks: aoki, camellias, azaleas, in heaps
  for (let i = 0; i < 1900 && bed.length < low; i++) { const b = lerp(b0 - 3, b1 + 3, r()), s = r() < 0.5 ? -1 : 1, k = 0.8 + 0.9 * r() ** 2, q = L.bank(b, s * (from(b, s) + 0.7 + 1.0 * k + 8 * r() ** 1.7)); if (L.off(q.x, q.z) < from(b, s) + 0.95 * k || bed.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < (p[2] + k) * 0.60)) continue; const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: 1.0 * k, H: 1.2 * k, y })) continue; bed.push([q.x, q.z, k]); S[i % 2].push([q.x, y - 0.08, q.z, r() * TAU, k]); if (i % 300 === 299) yield; }
  S.forEach((l, j) => { if (l.length) broads(W, broad({ kind: 'bush', seed: seed + j, limbs: false, clump: 0.32, leaf: 0.64, clouds: 7, hue: 0.20 + 0.12 * j, own: 0.14, near: 9 }), l, { shadow: false, hard: false }); }); yield;
  if (!lit) return []; const all = []; for (const s of [-1, 1]) for (let b = b0 - 1; b < b1; b += 1.7) { const q = L.bank(b, s * (from(b, s) + 0.6)); all.push([b, W.lamp(q.x, q.z, { reach: 10, k: 0.9, colour: 0xffb45c, on: true, ...lit })]); } return all;
}
