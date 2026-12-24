// A mountain path in the last days of autumn, after the maple valleys of the real hills: maples over the way, no two of one colour, some
// still half green, some at their reddest, some thinning out; behind them the dark of planted cedars; on the left the bank goes up, on the
// right it falls to a brook between stones, and beyond that the other slope stands up in all its colours. Leaves on everything.
//
//   place('maples', b0, [[b0, ...AUTUMN]], (W) => maplewood(W, b0, b1, {}))
//     seed       another wood
//     arch       true: the crowns may hang over the way, for a camera of its own that stands under them (LEVEL.still); false: nothing stands in the everyday camera's view
//     hue        how far on the autumn is: -0.1 greener, 0, 0.1 redder
//     brook      false: no water, the slope goes on down
// Returns { L, H }: the midline and the height of the ground
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeBoulder } from 'models/rocks.js';
import { maple, middleMaple, maples, farMaple, fallen, under, falling } from 'models/maple.js';
import { own, CRAG, sheet, grass, wave, rng, clamp, lerp, smooth, PI, TAU } from './land.js';
import { swardMat } from './sward.js';
import { sugi, conifers, farConifer } from './conifers.js';
import { shafts } from '../engine/skies.js';
import { water } from '../engine/water.js';
import { ranges } from './far.js';
import { way } from './way.js';
import { light } from './lights.js';

// ten in the morning at the end of October: a low sun ahead on the left, thin air, the sky deep blue over it
const [N0, F0] = light.noon;
export const AUTUMN = [{ ...N0, con: 1.26, exposure: 1.10, sat: 1.10, sun: { colour: 0xffe6bc, k: 5.4, line: 4.2, x: 34, z: 11, y: 25 }, sky: 0xa4bff0, ground: 0x8c6c4c, hemi: 0.80, air: 0xc9d8ea, top: 0x3f7cc8, bloom: 0.45, fog: [110, 720], film: { ...N0.film, zen: 0x2460b4, mid: 0x5f9cdc, hor: 0xd4e4ee, cum: 0.35, high: 0.5, sunC: 0xffe4b4, sunE: 0.36, flare: 0.5 } }, { ...F0, shade: [0.86, 0.90, 1.10], shadeK: 0.85, lift: 0.14, cloud: 0.0, rim: [1, 0.90, 0.72], rimK: 0.7 }];

const HUES = [0.10, 0.27, 0.40, 0.50, 0.60, 0.74], OLD = [{ seed: 1, height: 26, bole: 0.42, girth: 0.55, wide: 2.9 }, { seed: 2, height: 23, bole: 0.46, girth: 0.46, wide: 2.6 }, { seed: 3, height: 28, bole: 0.40, girth: 0.66, wide: 3.1 }];

export function* maplewood(world, b0, b1, { seed = 1, arch = false, hue = 0, brook = true } = {}) {
  const { W, B0, B1, midline } = own(world, b0, b1, 0), r = rng(seed * 19 + 4), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82;
  // ---- the ground: a shelf for the way, the bank on the left, the brook's bed on the right (18 to 25 m out, five metres down), the other slope
  const BED = -5.4, bed = (r) => clamp((r - 6) / 12), S = len * 0.72 + 250, x0 = MID.x - S / 2, z0 = MID.z - S / 2, ends = [[L.mid(B0 - 13), -1], [L.mid(B1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  const land = (q, x, z) => { const u = q.r, n = wave(x, z, 0.09, 3 + seed), m = wave(x, z, 0.23, 5), f = wave(x, z, 0.61, 2); if (u < 0) return 0.62 * Math.max(0, Math.min(-u, 70) - 6) * (0.72 + 0.6 * n) + 1.1 * (m - 0.5) * smooth((-u - 6) / 6) + 0.35 * (f - 0.5) * smooth((-u - 6) / 3);
    if (!brook) return -0.4 * Math.max(0, u - 7) * (0.8 + 0.4 * n) + 0.9 * (m - 0.5) * smooth((u - 6) / 5); const w = u + 3.4 * (wave(q.b * 9, 3, 0.11, seed) - 0.5); return BED * smooth(bed(w)) + 0.66 * Math.max(0, Math.min(w, 96) - 25) * (0.75 + 0.55 * n) + 1.0 * (m - 0.5) * smooth(Math.abs(w - 21.5) / 9 - 0.3) + 0.4 * (f - 0.5) * smooth((w - 6) / 4); };
  const H = (x, z) => { const q = side(x, z), f = q.d < 30 ? smooth((W.gap(x, z) - 2.2) / 6) : 1; return f && f * land(q, x, z); };

  // ---- where the maples stand: some near the way, more on the other slope and up the bank, never two of one colour side by side
  const NEAR = [], MIDDLE = [], FAR = [], CED = [[], [], []], CFAR = [[], []], put = [], free = (x, z, d) => put.every(p => Math.hypot(p[0] - x, p[1] - z) > (d + p[2]) / 2);
  const hueAt = (x, z) => { const near = put.filter(p => p[3] !== undefined && Math.hypot(p[0] - x, p[1] - z) < 13).map(p => p[3]); let best = 0, far = -1; for (let i = 0; i < 6; i++) { const h = HUES[(i + Math.floor(r() * 6)) % 6], d = Math.min(1, ...near.map(q => Math.abs(q - h) * 3)) + 0.8 * r() - 1.6 * Math.abs(h - 0.18 - 0.5 * wave(x, z, 0.07, 9 + seed)); if (d > far) { far = d; best = h; } } return best; };
  for (let i = 0; i < 1500 * Math.max(1, len / 110); i++) { const b = B0 - 6 + r() * (B1 - B0 + 14), s = r() < 0.42 ? -(4 + 34 * r() ** 1.3) : 4 + 64 * r(), q = L.bank(b, s), g = W.gap(q.x, q.z), d = Math.abs(s); if (g < 2.6 || brook && s > 17 && s < 26 || !free(q.x, q.z, d < 16 ? 7.4 : 5.6)) continue;
    const y = H(q.x, q.z), k = 0.82 + 0.42 * r(); if (!arch && d < 26 && !W.clear(q.x, q.z, { hw: 2.6 * k, H: 7 * k, y })) continue; const h = hueAt(q.x, q.z); put.push([q.x, q.z, 7, h]); (d < 15 ? NEAR : d < 46 ? MIDDLE : FAR).push([q.x, y - 0.05, q.z, r() * TAU, k, h]); if (i % 300 === 299) yield; }
  // cedars: dark and even behind them, up the bank and along the top of the other slope
  for (let i = 0; i < 2600 * Math.max(1, len / 110); i++) { const b = B0 - 6 + r() * (B1 - B0 + 16), s = r() < 0.5 ? -(13 + 46 * r()) : 34 + 62 * r(), q = L.bank(b, s), d = Math.abs(s), dense = wave(q.x, q.z, 0.06, 31 + seed); if (dense < (s < 0 ? 0.36 : 0.52) || !free(q.x, q.z, d < 30 ? 3.4 : 1.6)) continue; const y = H(q.x, q.z), k = 0.78 + 0.4 * r(); if (!arch && d < 30 && !W.clear(q.x, q.z, { hw: 0.9, H: 24 * k, y })) continue; put.push([q.x, q.z, 4]); if (d < 30) CED[i % 3].push([q.x, y, q.z, r() * TAU, k]); else CFAR[i % 2].push([q.x, y - 0.4, q.z, r() * TAU, k * 1.1]); if (i % 400 === 399) yield; }

  // ---- the floor: moss and litter, redder and drier under the maples
  const MOSS = new THREE.Color(0x66823e), DARK = new THREE.Color(0x46603a), LITTER = new THREE.Color(0x7a4a2c), NEEDLE = new THREE.Color(0x74583e), STONE = new THREE.Color(0x6c7274), mp = put.filter(p => p[3] !== undefined), shade = (x, z) => { let s = 0; for (const p of mp) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < 7.5) s = Math.max(s, 1 - smooth((d - 2) / 5.5)); } return s; };
  const tone = (x, z, c) => { const q = side(x, z), m = smooth((wave(x, z, 0.17, 4) - 0.35) * 3); return c.copy(DARK).lerp(MOSS, m).lerp(NEEDLE, 0.8 * smooth((wave(x, z, 0.12, 8) - 0.5) * 5)).lerp(LITTER, 0.82 * shade(x, z) * (0.6 + 0.4 * m)).lerp(STONE, brook ? 0.8 * smooth((3.4 - Math.abs(q.r - 21.5)) / 2) : 0); };
  sheet(W, { x0, z0, w: S, d: S, step: 1.9, h: H, tone, mat: swardMat(CRAG), name: 'forest floor' }); yield; way(world, b0 - 1, b1 + 1, { kind: 'earth', glow: 0.2 });
  if (brook) { W.add(water(S * 0.9, S * 0.9, { deep: 0x16383c, clear: 0.55, ripple: 0.10, scale: 0.16, glint: 0.8, name: 'brook' }), MID.x, MID.z, { y: BED + 0.42 }); }

  // ---- the trees
  for (const [x, y, z, ry, k, h] of NEAR) { const t = maple({ seed: [1, 3, 4][Math.floor(r() * 3)], hue: h + hue }); t.scale.setScalar(k); W.add(t, x, z, { y, ry, solid: [0.5 * k, 0.5 * k] }); for (const m of t.children) m.castShadow = m.castShadow && true; yield; }
  const by = new Map(), sort = (l, what, n) => l.forEach((p, i) => { const key = [what, i % n, p[5]].join(); by.has(key) ? by.get(key).push(p) : by.set(key, [p]); }); sort(MIDDLE, 'middle', 2); sort(FAR, 'far', 4);
  for (const [key, l] of by) { const [what, i, h] = key.split(','); if (what === 'far') W.many(farMaple(+i, 7, { hue: +h + hue }), l, { shadow: false }); else maples(W, middleMaple({ seed: [6, 2][+i], hue: +h + hue }), l, { hard: false }); yield; }
  CED.forEach((l, k) => conifers(W, sugi(OLD[k]), l)); CFAR.forEach((l, k) => W.many(farConifer('sugi', k, 23, {}), l, { shadow: false })); yield;

  // ---- leaves: under every maple in its own colour, few where people walk; stones by the brook and in the bank
  for (const h of HUES) { const T = [...NEAR, ...MIDDLE.filter(p => L.loc(p[0], p[2]).d < 28)].filter(p => p[5] === h).map(p => [p[0], p[2], 3.6 * p[4]]); if (T.length) fallen(W, { ...under(T, { seed: seed + h * 100, keep: (x, z) => { const g = W.gap(x, z), y = H(x, z); return y < BED + 0.6 && brook ? 0 : g < 0.3 ? 0.10 : 0.10 + 0.9 * smooth((g - 0.3) / 1.6); } }), y: H, hue: h + hue + 0.02, seed: 1 + h * 50 }); yield; }
  { const l = [[], [], []]; for (let i = 0; i < 260 * Math.max(1, len / 110); i++) { const b = B0 - 5 + r() * (B1 - B0 + 12), wet = brook && r() < 0.72, s = wet ? 21.5 + (r() - 0.5) * 11 : r() < 0.7 ? -(5 + 12 * r()) : 6 + 9 * r(), q = L.bank(b, s), k = (wet ? 0.5 + 1.1 * r() ** 2 : 0.35 + 0.7 * r() ** 2); if (W.gap(q.x, q.z) < 1.5 + k || !put.every(p => Math.hypot(p[0] - q.x, p[1] - q.z) > 0.9 + k)) continue; l[i % 3].push([q.x, H(q.x, q.z) - 0.25 * k, q.z, r() * TAU, k]); } l.forEach((p, i) => W.many(makeBoulder({ seed: i + 2, size: 1 }), p)); } yield;
  const src = [1, 2].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 7 : 12 }).children[0]), half = len * 0.36 + 30;
  grass(W, src, { x0: MID.x - half, z0: MID.z - half, w: half * 2, d: half * 2, S: 2.5, tone, h: H, kinds: [[1.3, 0.9], [1.3, 1.6]], bright: 1.7, keep: (x, z) => { const q = L.loc(x, z); if (q.d > 24 || q.b < B0 - 4 || q.b > B1 + 4 || W.gap(x, z) < 2.0 || H(x, z) < BED + 0.8 && brook) return 0; const n = wave(x, z, 0.23, 2) - 0.25 * shade(x, z); return n < 0.42 ? 0 : n < 0.64 ? 1 : 2; } }); yield;

  // ---- the air: light in beams between the crowns, leaves on their way down
  const s0 = AUTUMN[0].sun; { const l = []; for (let b = B0; b < B1; b += 4.2) { const q = L.bank(b + r() * 2, -7 + r() * 13); l.push([q.x, q.z, 1.6 + r() * 2.0, 15]); } W.add(shafts(l, { colour: 0xffe0a8, op: 0.13, lean: [s0.x / s0.y, s0.z / s0.y] }), 0, 0); }
  for (let b = B0 + 2; b < B1; b += 5) { const q = L.mid(b); falling(W, q.x, q.z, { wide: 26, high: 9, n: 34, hue: 0.42 + hue, seed: b }); }
  ranges(W, MID.x, MID.z, -8, B0, [[330, 60, 0.7, 3 + seed], [420, 92, 0.5, 6 + seed]], B1);
  yield; return { L, H, NEAR, MIDDLE, FAR };
}
