// A mountain path in the last days of autumn, after the maple valleys of the real hills: maples over the way, no two of one colour, some
// still half green, some at their reddest; behind them the dark of planted cedars; on the left the bank goes up, on the right it falls to a
// brook between stones, and beyond that the other slope stands up in all its colours. Leaves on everything. Life size as the people are (size.js).
//
//   place('maples', b0, [[b0, ...AUTUMN]], (W) => maplewood(W, b0, b1, {}))
//     seed       another wood
//     arch       true: the crowns may hang over the way, for a camera of its own that stands under them (LEVEL.still); false: nothing stands in the everyday camera's view
//     hue        how far on the autumn is: -0.1 greener, 0, 0.1 redder
//     brook      false: no water, the slope goes on down
//     trees      near ones set by hand: [[beat, metres to the right of the way's middle line, { seed, hue, height, lean, ... } (maple.js), turn, scale], ...]; the others keep clear of them
//     frame      trees beside or behind a camera that stands still, whose boughs hang into its picture: as `trees`, but nothing else moves aside for them
//     near       boughs out of focus before the lens of a camera that stands still (LEVEL.still), in the same measure as its p and t: { from, boughs: [[[left, up, into the picture], turn (0 it grows to the right,
//                PI to the left), { seed, reach, hue, ... } (softBough)], ...], leaf: [left, 0, into the picture] (where a few leaves come down close by) }
//     free       (x, z) => false where none of the others may stand (a view that is to stay open)
// Returns { L, H }: the midline and the height of the ground
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import { rockFinish, crackGeo } from 'models/rocks.js';
import { maple, middleMaple, maples, farMaple, carpet, softBough, falling } from 'models/maple.js';
import { own, sheet, wave, rng, clamp, lerp, smooth, TAU } from './land.js';
import { swardMat } from './sward.js';
import { sugi, conifers, farConifer } from './conifers.js';
import { shafts } from '../engine/skies.js';
import { brook as stream, brookLine } from './brook.js';
import { horizon } from './horizon.js';
import { way } from './way.js';
import { light } from './lights.js';
import { LIFE } from './size.js';
import { posAt } from '../engine/path.js';

// ten in the morning at the end of October: a low sun ahead on the left, thin air, the sky deep blue over it
const [N0, F0] = light.noon;
export const AUTUMN = [{ ...N0, con: 1.26, exposure: 1.10, sat: 1.10, sun: { colour: 0xffe6bc, k: 5.4, line: 4.2, x: 34, z: 11, y: 25 }, sky: 0xa4bff0, ground: 0x8c6c4c, hemi: 0.95, air: 0xc9d8ea, top: 0x3f7cc8, bloom: 0.45, fog: [110, 720], film: { ...N0.film, zen: 0x2460b4, mid: 0x5f9cdc, hor: 0xd4e4ee, cum: 0.35, high: 0.5, sunC: 0xffe4b4, sunE: 0.36, flare: 0.5 } }, { ...F0, shade: [0.93, 0.92, 1.05], shadeK: 0.80, lift: 0.22, cloud: 0.0, rim: [1, 0.90, 0.72], rimK: 0.7 }];

// the near ones and those in the middle distance: some broad and low, some that went up first
export const KINDS = [{ seed: 12 }, { seed: 9, height: 8.4, wide: 4.0, bole: 0.24 }, { seed: 3, height: 7.6 }, { seed: 14, height: 8.8, wide: 4.2, bole: 0.20 }, { seed: 13, height: 7.2 }];
export const CEDAR = 0x24584a, HUES = [0.10, 0.27, 0.40, 0.50, 0.60, 0.74], OLD = [{ seed: 1, height: 26, bole: 0.42, girth: 0.55, wide: 2.9 }, { seed: 2, height: 23, bole: 0.46, girth: 0.46, wide: 2.6 }, { seed: 3, height: 28, bole: 0.40, girth: 0.66, wide: 3.1 }];
// (red and gold all round: what lies in the shade here is lit warmly, and more than under other trees)
const under = (m, k, name) => { const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= vec3(${k.map(v => v.toFixed(2))});`); }; m.customProgramCacheKey = () => 'under maples ' + name + key(); return m; };
export const stoneMat = (i) => once('brook stone' + i, () => under(rockFinish(new THREE.MeshStandardMaterial({ color: [0xa89f92, 0xb0a698, 0x9a9488][i % 3], vertexColors: true, roughness: 0.94 }), { dust: 0x66752f, dustK: 0.92, crack: 0x34302a, bump: 1.3, size: 1.7 }), [1.30, 1.08, 0.80], 'stone'));
export const floorMat = () => once('maple forest floor', () => under(swardMat('c = c * 0.72 + vec3(0.046, 0.058, 0.020);'), [1.75, 1.60, 1.05], 'floor'));

export function* maplewood(world, b0, b1, { seed = 1, arch = false, hue = 0, brook = true, trees = [], frame = [], near = null, free: open = () => true } = {}) {
  const { W, B0, B1, midline } = own(world, b0, b1, 0), r = rng(seed * 19 + 4), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82;
  // ---- the ground: a shelf for the way, the bank on the left, the brook's bed on the right (22 to 30 m out, some six metres down, it comes toward us in steps), the other slope
  const S = len * 0.72 + 270, x0 = MID.x - S / 2, z0 = MID.z - S / 2, ends = [[L.mid(B0 - 13), -1], [L.mid(B1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  const bend = (b) => 5.0 * (wave(b * 9, 3, 0.08, seed) - 0.5), wander = (q) => q.r + bend(q.b), BR = brookLine(Array.from({ length: Math.ceil((B1 - B0 + 26) / 1.5) }, (_, i) => { const b = B0 - 13 + i * 1.5, q = L.bank(b, 26 - bend(b)); return [q.x, q.z]; }), { y0: -6.0, y1: -6.0 + 0.024 * len, step: 10 });
  const land = (q, x, z) => { const u = q.r, n = wave(x, z, 0.06, 3 + seed), m = wave(x, z, 0.19, 5), f = wave(x, z, 0.53, 2); if (u < 0) { const v = Math.min(-u, 84); return 0.40 * Math.max(0, v - 7) * (0.70 + 0.6 * n) + 0.10 * Math.max(0, v - 26) + 0.9 * (m - 0.5) * smooth((v - 7) / 9) + 0.22 * (f - 0.5) * smooth((v - 7) / 4); }
    if (!brook) return -0.34 * Math.max(0, u - 7) * (0.8 + 0.4 * n) + 0.9 * (m - 0.5) * smooth((u - 6) / 8); const w = wander(q), far = clamp((w - 60) / 20), bed = lerp(BR.level(x, z), -4.5, far) - 0.55; return bed * smooth((w - 7) / 15) + 0.50 * Math.max(0, Math.min(w, 120) - 30) * (0.72 + 0.6 * n) + 0.9 * (m - 0.5) * smooth(Math.abs(w - 26) / 12 - 0.3) + 0.3 * (f - 0.5) * smooth((w - 7) / 5); };
  const known = new Map(), H = (x, z) => { const key = Math.round(x * 20) * 65536 + Math.round(z * 20); let h = known.get(key); if (h === undefined) { const q = side(x, z), f = q.d < 34 ? smooth((W.gap(x, z) - 2.2) / 7) : 1; known.set(key, h = f && f * land(q, x, z)); } return h; };

  // ---- where the maples stand: some near the way, more on the other slope and up the bank, never two of one colour side by side
  const NEAR = [], MIDDLE = [], FAR = [], CED = [[], [], []], CFAR = [[], []], put = [], room = (x, z, d) => put.every(p => Math.hypot(p[0] - x, p[1] - z) > (d + p[2]) / 2);
  const setOut = (l) => l.map(([b, s, o, turn = 0, k = LIFE]) => { const q = L.bank(b, s), y = H(q.x, q.z) - 0.08; put.push([q.x, q.z, 11, o.hue ?? 0.55, 3.9 * k]); return [q.x, y, q.z, turn, k, o]; }), byHand = setOut(trees);
  const hueAt = (x, z) => { const near = put.filter(p => p[3] !== undefined && Math.hypot(p[0] - x, p[1] - z) < 21).map(p => p[3]); let best = 0, far = -1; for (let i = 0; i < 6; i++) { const h = HUES[(i + Math.floor(r() * 6)) % 6], d = Math.min(1, ...near.map(q => Math.abs(q - h) * 3)) + 0.8 * r() - 1.6 * Math.abs(h - 0.18 - 0.5 * wave(x, z, 0.045, 9 + seed)); if (d > far) { far = d; best = h; } } return best; };
  for (let i = 0; i < 1500 * Math.max(1, len / 110); i++) { const b = B0 - 8 + r() * (B1 - B0 + 18), s = r() < 0.42 ? -(5 + 46 * r() ** 1.3) : 5 + 88 * r(), q = L.bank(b, s), g = W.gap(q.x, q.z), d = Math.abs(s); if (g < 3.4 || !open(q.x, q.z) || brook && s > 20 && s < 33 || !room(q.x, q.z, d < 20 ? 11 : 7.6)) continue;
    const y = H(q.x, q.z), k = LIFE * (0.80 + 0.42 * r()); if (!arch && d < 34 && !W.clear(q.x, q.z, { hw: 2.6 * k, H: 7 * k, y })) continue; const h = hueAt(q.x, q.z); put.push([q.x, q.z, 11, h, 3.9 * k]); (d < 17 ? NEAR : d < 44 ? MIDDLE : FAR).push([q.x, y - 0.08, q.z, r() * TAU, k, h]); if (i % 300 === 299) yield; }
  // cedars: dark and even behind them, up the bank and along the top of the other slope
  for (let i = 0; i < 2600 * Math.max(1, len / 110); i++) { const b = B0 - 8 + r() * (B1 - B0 + 20), s = r() < 0.5 ? -(16 + 56 * r()) : 46 + 74 * r(), q = L.bank(b, s), d = Math.abs(s), dense = wave(q.x, q.z, 0.05, 31 + seed); if (dense < (s < 0 ? 0.36 : 0.50) || !open(q.x, q.z) || !room(q.x, q.z, d < 34 ? 4.4 : 2.2)) continue; const y = H(q.x, q.z), k = 0.92 + 0.42 * r(); if (!arch && d < 34 && !W.clear(q.x, q.z, { hw: 0.9, H: 24 * k, y })) continue; put.push([q.x, q.z, 5]); if (d < 34) CED[i % 3].push([q.x, y, q.z, r() * TAU, k]); else CFAR[i % 2].push([q.x, y - 0.4, q.z, r() * TAU, k * 1.15]); if (i % 400 === 399) yield; }

  byHand.push(...setOut(frame));

  // ---- the floor: moss and litter, redder and drier under the maples; over it the leaves, each tree's in its own colour, few where people walk, none in the water
  const MOSS = new THREE.Color(0x667f38), DARK = new THREE.Color(0x4f6634), LITTER = new THREE.Color(0x6a4228), NEEDLE = new THREE.Color(0x64492f), STONE = new THREE.Color(0x646a6a), mp = put.filter(p => p[3] !== undefined), GRID = new Map(); mp.forEach(p => { const i = Math.floor(p[0] / 16), j = Math.floor(p[1] / 16); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (i + a) + ',' + (j + b); GRID.has(k) ? GRID.get(k).push(p) : GRID.set(k, [p]); } });
  const crown = (x, z) => { let s = 0, h = 0, w = 1e-4; for (const p of GRID.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)) || []) { const d = Math.hypot(p[0] - x, p[1] - z) / p[4]; s = Math.max(s, 1 - smooth((d - 0.55) / 1.05)); const e = Math.exp(-1.6 * d * d); h += p[3] * e; w += e; } return [s, w > 0.01 ? h / w : 0.5]; }, memo = new Map(), at = (x, z) => { const k = x.toFixed(2) + ',' + z.toFixed(2); let v = memo.get(k); if (!v) memo.set(k, v = crown(x, z)); return v; };
  const tone = (x, z, c) => { const q = side(x, z), m = smooth((wave(x, z, 0.17, 4) - 0.35) * 3); return c.copy(DARK).lerp(MOSS, m).lerp(NEEDLE, 0.7 * smooth((wave(x, z, 0.12, 8) - 0.5) * 5)).lerp(LITTER, 0.75 * at(x, z)[0] * (0.6 + 0.4 * m)).lerp(STONE, brook ? 0.85 * smooth((6 - Math.abs(wander(q) - 26)) / 3) : 0); };
  // (fine round the way and the brook, coarse beyond, the one reaching a little under the other)
  const wet = (x, z) => brook ? Math.abs(wander(side(x, z)) - 26) : 99, much = (x, z) => { const s = at(x, z)[0], g = W.gap(x, z), w = wet(x, z); return (0.26 + 0.80 * s) * (0.16 + 0.84 * smooth((g - 0.2) / 2.4)) * smooth((w - 3.6) / 1.6); }, hueOf = (x, z) => 0.55 + 0.50 * (at(x, z)[1] - 0.5) + hue;
  for (const [step, hole] of [[1.8, (x, z) => side(x, z).d > 44], [5.4, (x, z) => side(x, z).d < 38]]) { const G = { x0, z0, w: Math.ceil(S / 5.4) * 5.4, d: Math.ceil(S / 5.4) * 5.4, step, h: step < 2 ? H : (x, z) => H(x, z) - 0.25, hole }; sheet(W, { ...G, tone, mat: floorMat(), name: 'forest floor' }); yield; carpet(W, { ...G, size: LIFE, hue: hueOf, much }); yield; }
  way(world, b0 - 1, b1 + 1, { kind: 'earth', glow: 0.2 }); { const q = L.mid(B0 - 6), e = L.mid(B1 + 6), x1 = Math.min(q.x, e.x) - 8, z1 = Math.min(q.z, e.z) - 8; carpet(W, { x0: x1, z0: z1, w: Math.abs(e.x - q.x) + 16, d: Math.abs(e.z - q.z) + 16, step: 1.2, h: () => 0.035, size: LIFE, hue: hueOf, hole: (x, z) => W.gap(x, z) > 3.4, much: (x, z) => { const g = W.gap(x, z); return (0.12 + 0.6 * at(x, z)[0]) * (0.10 + 0.90 * smooth((g - 0.9) / 1.6)); } }); } yield;
  if (brook) { stream(W, BR, { wide: 7 }); const [, , dx, dz] = BR.point(BR.long / 2), q = L.bank(B0 - 6, 26), e = L.bank(B1 + 6, 26), x1 = Math.min(q.x, e.x) - 8, z1 = Math.min(q.z, e.z) - 8;
    carpet(W, { x0: x1, z0: z1, w: Math.abs(e.x - q.x) + 16, d: Math.abs(e.z - q.z) + 16, step: 1.6, h: (x, z) => BR.level(x, z) + 0.05, size: LIFE, hue: () => 0.52 + hue, drift: [-dx * 0.35, -dz * 0.35], hole: (x, z) => BR.at(x, z).d > 5.6 || BR.falls.some(f => Math.abs((x - f[0]) * f[2] + (z - f[1]) * f[3]) < 1.8 && Math.hypot(x - f[0], z - f[1]) < 9), much: (x, z) => { const d = BR.at(x, z).d; return (0.10 + 0.34 * smooth((d - 2.0) / 2.4) * wave(x, z, 0.4, 7)) * (1 - smooth((d - 3.6) / 1.4)) * Math.min(1, ...BR.falls.map(f => Math.hypot(x - f[0], z - f[1]) > 11 ? 1 : smooth((Math.abs((x - f[0]) * f[2] + (z - f[1]) * f[3]) - 2.2) / 1.8))); } }); } memo.clear(); yield;

  // ---- the trees (on a slope they stand as deep as their lower side asks for)
  const sink = (l, w) => l.forEach(p => { p[1] += Math.min(H(p[0] - w, p[2]), H(p[0] + w, p[2]), H(p[0], p[2] - w), H(p[0], p[2] + w)) - H(p[0], p[2]); }); sink(byHand, 0.7); sink(NEAR, 0.7); sink(MIDDLE, 0.7); for (const l of CED) sink(l, 0.9);
  for (const [x, y, z, ry, k, h] of [...byHand, ...NEAR]) { const o = typeof h === 'object' ? { ...h, hue: (h.hue ?? 0.55) + hue } : { ...KINDS[Math.floor(r() * 3)], hue: h + hue }; W.add(maple(o), x, z, { y, ry, s: k, solid: [0.4 * k, 0.4 * k] }); yield; }
  const by = new Map(), sort = (l, what, n) => l.forEach((p, i) => { const key = [what, i % n, p[5], what === 'far' ? 0 : Math.floor(L.loc(p[0], p[2]).b / 9)].join(); by.has(key) ? by.get(key).push(p) : by.set(key, [p]); }); sort(MIDDLE, 'middle', 2); sort(FAR, 'far', 3);
  for (const [key, l] of by) { const [what, i, h] = key.split(','); if (what === 'far') W.many(farMaple(+i, 7, { hue: +h + hue }), l, { shadow: false }); else maples(W, middleMaple({ ...KINDS[3 + +i], hue: +h + hue }), l, { hard: false }); yield; }
  CED.forEach((l, k) => conifers(W, sugi({ ...OLD[k], colour: CEDAR }), l)); CFAR.forEach((l, k) => W.many(farConifer('sugi', k, 23, { colour: CEDAR }), l, { shadow: false })); yield;

  // ---- stones: across the brook where it falls, along its banks, small ones between; a few in the bank over the way
  { const l = [[], [], [], [], []], lay = (x, z, k, up = 0.1) => { if (W.gap(x, z) > 2.0 + k && put.every(p => Math.hypot(p[0] - x, p[1] - z) > 1.2 + k)) l[k > 0.9 ? Math.floor(r() * 3) : 3 + Math.floor(r() * 2)].push([x, Math.min(H(x - 0.7 * k, z), H(x + 0.7 * k, z), H(x, z - 0.7 * k), H(x, z + 0.7 * k)) + up * k, z, r() * TAU, k]); };       // (on a slope it sits in the ground, it does not stand out of it)
    if (brook) { for (const [x, z, dx, dz] of BR.falls) { let u = -6.5; while (u < 6.5) { const k = 0.7 + 1.3 * r() ** 1.6; u += k * 0.8; if (Math.abs(u) > 1.4 || r() < 0.35) { const a = (r() - 0.5) * 1.6; lay(x - dz * u + dx * a, z + dx * u + dz * a, k, 0.38); } u += k * (0.9 + 0.9 * r()); } } for (let i = 0, n = Math.round(BR.long * 1.1); i < n; i++) { const [x, z, dx, dz] = BR.point(r() * BR.long), u = (r() < 0.5 ? -1 : 1) * (3.6 + 3.4 * r()), k = 0.32 + 1.3 * r() ** 2.6; lay(x - dz * u, z + dx * u, k, 0.15); } }
    for (let i = 0; i < 40 * len / 110; i++) { const q = L.bank(B0 - 5 + r() * (B1 - B0 + 12), r() < 0.7 ? -(7 + 13 * r()) : 7 + 9 * r()); lay(q.x, q.z, 0.35 + 0.9 * r() ** 2); }
    l.forEach((p, i) => { if (!p.length) return; const m = mesh(once('brook stone shape' + i, () => crackGeo(31 + i * 5, i < 3 ? 18 : 10, 8)), stoneMat(i)), o = new THREE.Group(); m.name = 'stone'; o.add(m); o.name = 'stone'; W.many(o, p); }); } yield;

  // ---- the air: light in beams between the crowns, leaves on their way down
  const s0 = AUTUMN[0].sun; { const l = []; for (let b = B0; b < B1; b += 5) { const q = L.bank(b + r() * 2, -9 + r() * 17); l.push([q.x, q.z, 2.2 + r() * 2.6, 20]); } W.add(shafts(l, { colour: 0xffe0a8, op: 0.17, lean: [s0.x / s0.y, s0.z / s0.y] }), 0, 0); }
  for (let b = B0 + 2; b < B1; b += 5) { const q = L.mid(b); falling(W, q.x, q.z, { wide: 34, high: 13, n: 30, hue: 0.42 + hue, size: LIFE, seed: b }); }
  if (near) { let x = 0, z = 0; const S2 = Math.SQRT1_2; for (let i = -9; i <= 9; i++) { const p = posAt((near.from ?? b0) + i / 10); x += p.x / 19; z += p.z / 19; } const at = ([l, , f]) => [x + (f + l) * S2, z + (f - l) * S2]; for (const [p, turn = 0, o] of near.boughs || []) W.add(softBough({ hue: 0.74, ...o }), ...at(p), { y: p[1], ry: 1.25 * Math.PI + turn }); if (near.leaf) falling(W, ...at(near.leaf), { wide: 5, high: 8, n: 5, hue: 0.50 + hue, size: LIFE, seed: 3 }); }
  horizon(W, MID.x, MID.z, 6, B0, B1);
  yield; return { L, H, NEAR, MIDDLE, FAR };
}
