// The middle of the song, on the way up the mountain: places after what one meets on a real mountain of Japan in the last days of October. Each has its own light;
// nobody is in them. They are laid out along the way from beat `from` to beat `to`, whatever the taps between are.
//
//   place('maples', from, [[from, ...MAPLES]], (W) => maples(W, from, to), { early: 1 })
//     A gully full of maples: scarlet up the left bank, gold and orange on the other side of the brook, dark cedars above. At its head stands a wall of grey rock with a
//     waterfall, and the way goes over the water at its foot, on a bridge of logs. Every tap lets more water over the edge, and one sees it come down
//   place('cedars', from, [[from, ...CEDARS]], (W) => cedars(W, from, to), { early: 1 })
//     The old wood above it, four hundred years old. The way runs right up to the foot of the oldest tree and turns off there; at the end it goes through between two giants, under
//     a rope of rice straw that hangs from the one to the other. Every tap lets one more beam of the low sun down through the crowns
import * as THREE from 'three';
import { mesh, once, held } from 'models/core.js';
import { MPB, posAt } from 'engine/path.js';
import { CHART } from 'engine/chart.js';
import { sections, toXZ } from 'engine/road.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { SKY, shafts } from 'engine/skies.js';
import { rockFinish, crackGeo } from 'models/rocks.js';
import { maple, middleMaple, maples as plant, farMaple, carpet, falling, flurry } from 'models/maple.js';
import { fern, sasa, undergrowth } from 'models/undergrowth.js';
import { woodFloor } from 'models/woodfloor.js';
import { wave, rng, clamp, lerp, smooth, midline, corners, TAU } from 'places/land.js';
import { AUTUMN, stoneMat, KINDS, CEDAR } from 'places/maplewood.js';
import { sugi, conifers, farConifer, barkMat } from 'places/conifers.js';
import { waterfall } from 'places/waterfall.js';
import { brook, brookLine } from 'places/brook.js';
import { horizon } from 'places/horizon.js';
import { way } from 'places/way.js';
import { LIFE } from 'places/size.js';
import { cedaravenue, GROVE } from 'places/cedaravenue.js';
import { strawRope, strawRing, stemAt } from 'models/strawrope.js';
import { motes } from 'places/air.js';

const { max, min, abs, hypot, floor, round, sin, cos, atan2, PI } = Math, S2 = Math.SQRT1_2;

// ---------------------------------------------------------------- the maple gully
// ten in the morning: the sun stands low over the rim on the left, before us. The rock lies in its own shade, blue and cool; the leaves have the light in them
export const MAPLES = [{ ...AUTUMN[0], con: 1.24, exposure: 1.08, sat: 1.02, sky: 0xaec6f2, hemi: 1.0, fog: [120, 760] }, { ...AUTUMN[1] }];
const YOUNG = { seed: 21, height: 3.0, wide: 1.75, bole: 0.10, girth: 0.05 }, OLD = [{ seed: 1, height: 26, bole: 0.42, girth: 0.55, wide: 2.9 }, { seed: 2, height: 23, bole: 0.46, girth: 0.46, wide: 2.6 }, { seed: 3, height: 28, bole: 0.40, girth: 0.66, wide: 3.1 }];

// (the cedars stand before the light: with the bark they have in their own wood their feet would be black posts between the red)
const litBark = () => once('bark before the light', () => { const a = barkMat('sugi'), m = a.clone(); m.name = 'bark before the light'; m.color.setRGB(1.75, 1.42, 1.22); m.emissive.set(0x3a2418); m.emissiveIntensity = 0.55; m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; return m; });

export function* maples(W, b0, b1, { seed = 1 } = {}) {
  const r = rng(seed * 29 + 6), L = midline(b0, b1, { w: 5 }), M0 = L.mid((b0 + b1) / 2), len = (b1 - b0) * MPB * S2;
  // where the way comes to the water: in the middle of the longest straight piece near the end that runs to the left, toward the wall, so that no corner lies on the bridge.
  // From there at(f, q): f metres on, q to the right as we look; on(t, u): t metres along that piece, u to the right of it
  const cs = corners(b1 - 9, b1 + 5), [c0, c1] = cs.slice(1).map((c, i) => [cs[i].beat, c.beat, c.dir]).filter(([a, b, d]) => d === 'A' && (a + b) / 2 < b1 - 0.5).sort((p, q) => q[1] - q[0] - p[1] + p[0])[0] || [b1 - 3.4, b1 - 0.6], bF = (c0 + c1) / 2;
  const O = { ...posAt(bF), dx: L.mid(bF).dx, dz: L.mid(bF).dz }, at = (f, q) => [O.x + O.dx * f - O.dz * q, O.z + O.dz * f + O.dx * q], on = (t, u) => [O.x + t, O.z + u], in0 = (x, z) => { const a = x - O.x, c = z - O.z; return [a * O.dx + c * O.dz, c * O.dx - a * O.dz]; };
  // how far the way itself goes to one side of its middle line round beat b: s -1 to the left, 1 to the right
  const reach = (b, s, over = 1.4) => { let m = 0; for (let i = -8; i <= 8; i++) { const p = posAt(b + i / 8 * over), q = L.loc(p.x, p.z); m = max(m, s * q.r); } return m; };
  const ends = [[L.mid(b0 - 13), -1], [L.mid(b1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };

  // ---- the wall at the head of the gully: it stands across our view, the water comes down where it bends, and it goes on beside the way
  const line = [at(-46, -52), at(-34, -43), at(-20, -34), at(-3, -29), at(3, -22), at(8.5, -15.5)], beside = []; for (let b = bF + 3.2; b < b1 + 13; b += 1.5) { const q = L.bank(b, -(reach(b, -1) + 9.5 + 26 * smooth((b - b1 - 1) / 11))); beside.push([q.x, q.z]); }
  const pool = -1.35, F = yield* waterfall(W, { line: [...line, ...beside], at: 0, foot: at(2.0, -23.5), high: 38, top: (s, s0) => 38 - 12 * smooth((s0 - s) / 34) - 27 * smooth((s - s0 - 10) / 66), pool, sun: 0.10, seed, spray: 0.17 }); yield;

  // ---- the water: the pool at its foot, out of it under the bridge, over a dam of stones, round the bend and as a brook along the right side of the way, back down the gully
  const P0 = on(3.5, -14), mouth = on(1.5, -5), dam = on(-2.5, 7.5), OUT = []; for (let b = b0 - 10; b < bF - 3.4; b += 1.5) { const q = L.bank(b, reach(b, 1) + 12.5 + 2.5 * wave(b * 9, 3, 0.08, seed)); OUT.push([q.x, q.z]); } OUT.push(on(-15, 13), on(-7, 12.5), dam);
  const y0 = pool - 0.030 * len - 0.7, B = brookLine(OUT, { y0, y1: pool, step: 9.5, last: 0.8 });
  const seg = (x, z, a, c) => { const dx = c[0] - a[0], dz = c[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const shore = (x, z) => min(hypot(x - P0[0], z - P0[1]) - 9.8 - 1.8 * (wave(x, z, 0.33, 2) - 0.5), seg(x, z, mouth, dam) - 3.1, seg(x, z, mouth, P0) - 5, seg(x, z, P0, [F.foot.x, F.foot.z]) - 6.5), stream = (x, z) => { const q = B.at(x, z); return [q.d - 2.9 - 1.1 * (wave(x, z, 0.29, 6) - 0.5), B.yAt(q.s)]; };

  // ---- the ground: a shelf for the way, the bank on the left, the brook's bed on the right, beyond it the other slope; toward the fall it opens into a bowl
  const land = (q, x, z) => { const u = q.r, n = wave(x, z, 0.06, 3 + seed), m = wave(x, z, 0.19, 5), f = wave(x, z, 0.53, 2), rough = (v) => 0.9 * (m - 0.5) * smooth(v / 8) + 0.26 * (f - 0.5) * smooth(v / 4);
    if (u < 0) { const v = min(-u, 90) - 7.5 - 17 * smooth((q.b - bF + 11) / 7) * (1 - smooth((q.b - bF - 1) / 4)); return 0.56 * max(0, v) * (0.72 + 0.56 * n) + rough(v); }
    const v = min(u, 120) - lerp(21, 13, smooth((q.b - bF - 2.5) / 3)) - reach(q.b, 1); return 0.54 * max(0, v) * (0.74 + 0.52 * n) + rough(v + 6) - 0.5 * smooth(1 - abs(v + 6) / 6); };
  const known = new Map(), H = (x, z) => { const key = round(x * 20) * 65536 + round(z * 20); let h = known.get(key); if (h !== undefined) return h; const q = side(x, z), g = q.d < 34 ? smooth((W.gap(x, z) - 2.2) / 7) : 1; h = g && g * land(q, x, z);
    const [f, p] = in0(x, z), back = p < 4 ? F.behind(x, z) : -9, deep = back > 1 ? F.within(x, z) : 0; if (deep > 1.5) h = max(h, lerp(h, F.top(x, z) - 0.35 + 0.30 * max(0, back - 8), smooth((deep - 1.5) / 1.5)));
    const [d, y] = stream(x, z); if (d < 9 && q.b < bF + 3.5) h = min(h, lerp(y - 0.75, max(h, y + 0.4), smooth((d + 1.6) / 5.2))); if (abs(f) < 40) { const w = shore(x, z); if (w < 6 && back < 3) h = lerp(pool - 1.15, h, smooth((w + 1.4) / 4.2)); } known.set(key, h); return h; };

  // ---- from where the fall is seen: nothing tall may come between
  const eyes = []; for (const tall of [false, true]) for (let b = b0; b <= bF + 0.4; b += 1) eyes.push({ b, p: poseAt(focusAt(b, tall), 0, b, tall).p }); const spots = [7, 14, 22].map(y => [F.foot.x, y, F.foot.z]);
  const opens = (x, z, y, R, low, high) => eyes.every(({ b, p }) => { let n = 0; for (const s of spots) { const dx = s[0] - p[0], dz = s[2] - p[2], l = dx * dx + dz * dz, t = ((x - p[0]) * dx + (z - p[2]) * dz) / l; if (t < 0.02 || t > 0.97) continue; if (hypot(p[0] + dx * t - x, p[2] + dz * t - z) < R) { const h = p[1] + (s[1] - p[1]) * t; if (h > y + low && h < y + high) n++; } } if (b > bF - 7.5) { const dx = F.foot.x - p[0], dz = F.foot.z - p[2], l = dx * dx + dz * dz, t = ((x - p[0]) * dx + (z - p[2]) * dz) / l; if (t > 0.02 && t < 1.1 && hypot(p[0] + dx * t - x, p[2] + dz * t - z) < R + 4) { const h = p[1] * (1 - t); if (h > y + low - 1 && h < y + high) return false; } } return b > bF - 10 ? !n : n < 2; });
  // (what stands beyond the last beat is gone before the camera comes there: only the pictures up to then count)
  const clear = (x, z, { hw, H, y }) => { if (L.loc(x, z).b < b1 + 1.6) return W.clear(x, z, { hw, H, y }); for (const tall of [false, true]) for (let b = b1 - 14; b <= b1 + 1; b += 1) { const p = poseAt(focusAt(b, tall), 0, b, tall).p; if (hypot(x - p[0], z - p[2]) < hw + 8) return false; for (let a = 0; a < 4; a++) { const q = posAt(min(b + a, b1 + 1.5)), dx = q.x - p[0], dz = q.z - p[2], l = dx * dx + dz * dz, t = clamp(((x - p[0]) * dx + (z - p[2]) * dz) / l), h = p[1] * (1 - t); if (hypot(p[0] + dx * t - x, p[2] + dz * t - z) < hw + 0.5 && h > y && h < y + H) return false; } } return true; };

  // ---- where the trees stand: on the left from scarlet to wine, on the right gold and orange, never two of one colour side by side; cedars behind them, and closed before us where the gully ends
  const NEAR = [], MIDDLE = [], FAR = [], SMALL = [], CED = [[], [], []], CFAR = [[], []], put = [], room = (x, z, d) => put.every(p => hypot(p[0] - x, p[1] - z) > (d + p[2]) / 2), LEFT = [0.46, 0.58, 0.66, 0.74, 0.82, 0.92], RIGHT = [0.06, 0.18, 0.26, 0.33, 0.40, 0.50, 0.70];
  const low = (x, z, w) => min(H(x - w, z), H(x + w, z), H(x, z - w), H(x, z + w), H(x, z)), hueAt = (x, z, list) => { const near = put.filter(p => p[3] !== undefined && hypot(p[0] - x, p[1] - z) < 20).map(p => p[3]); let best = list[0], most = -9; for (let i = 0; i < 6; i++) { const h = list[floor(r() * list.length)], d = min(0.4, ...near.map(q => abs(q - h))) + 0.25 * r(); if (d > most) { most = d; best = h; } } return best; };
  const wet = (x, z) => min(shore(x, z), stream(x, z)[0] + 1), onWall = (x, z) => { const [, p] = in0(x, z); return p < 5 || side(x, z).b > bF ? F.behind(x, z) : -99; };
  for (let i = 0; i < 4200; i++) { const b = b0 - 8 + r() * (b1 - b0 + 24), s = r() < 0.5 ? -(5 + 58 * r() ** 1.25) : 5 + 92 * r(), q = L.bank(b, s), x = q.x, z = q.z, g = W.gap(x, z), d = abs(s); if (g < 3.6) continue; const back = onWall(x, z), top = back > 1.0 && F.edge(x, z) > 0.6, rim = top && F.edge(x, z) < 8; if (back > -3.5 && !top || !room(x, z, d < 20 && !top ? 10.5 : rim ? 6.0 : d > 36 ? 6.4 : 7.4) || !top && wet(x, z) < 2.8) continue;
    const y = rim ? F.top(x, z) + 0.2 : low(x, z, 0.7) - 0.08, k = LIFE * (rim ? 0.55 + 0.35 * r() : 0.78 + 0.42 * r()); if (d < 36 && !top && !clear(x, z, { hw: 2.6 * k, H: 7 * k, y })) continue; if (!opens(x, z, y, 3.0 * k, 1.6 * k, 7.6 * k)) continue; const h = hueAt(x, z, s < 0 || top ? LEFT : RIGHT); put.push([x, z, rim ? 7 : 10.5, h, 3.9 * k]); (d < 17 && !top ? NEAR : d < 27 || rim ? MIDDLE : FAR).push([x, y, z, r() * TAU, k, h]); if (i % 300 === 299) yield; }
  // (young ones between them, no higher than a man or two)
  for (let i = 0, n = 0; i < 900 && n < 64; i++) { const b = b0 - 5 + r() * (b1 - b0 + 12), s = (r() < 0.6 ? -1 : 1) * (4.5 + 24 * r() ** 1.2), q = L.bank(b, s), x = q.x, z = q.z, k = LIFE * (0.50 + 0.55 * r()); if (W.gap(x, z) < 1.4 + 1.5 * k || onWall(x, z) > -3 || wet(x, z) < 1.2 || !put.every(p => hypot(p[0] - x, p[1] - z) > 1.2 + 1.1 * k)) continue; const y = low(x, z, 0.4) - 0.06; if (!clear(x, z, { hw: 1.1 * k, H: 3 * k, y }) || !opens(x, z, y, 1.2 * k, 0, 3.2 * k)) continue; put.push([x, z, 2.4 * k]); SMALL.push([x, y, z, r() * TAU, k, hueAt(x, z, s < 0 ? [0.55, 0.72, 0.86] : [0.24, 0.42, 0.60])]); n++; }
  for (let i = 0; i < 4400; i++) { const b = i % 4 ? b0 - 8 + r() * (b1 - b0 + 24) : b1 + 3 + r() * 13, end = smooth((b - b1 - 1.4) / 4), s = r() < 0.55 ? -(lerp(18, 7, end) + 60 * r()) : lerp(40, 7, end) + 80 * r(), q = L.bank(b, s), x = q.x, z = q.z, back = onWall(x, z), top = back > 1.0 && F.edge(x, z) > 0.6, dense = wave(x, z, 0.05, 31 + seed) + 0.4 * smooth((back - 12) / 14) * top + 0.6 * end; if (dense < (s < 0 ? 0.50 : 0.55) || W.gap(x, z) < 4.5 || !room(x, z, abs(s) < 40 ? 4.6 : 2.2) || back > -3 && !(top && F.edge(x, z) > 7) || wet(x, z) < 4) continue; const y = low(x, z, 0.9), k = 1.25 + 0.5 * r(); if (abs(s) < 36 && !top && !clear(x, z, { hw: 0.9 * k, H: 24 * k, y }) || !opens(x, z, y, 2.4 * k, 5 * k, 26 * k)) continue; put.push([x, z, 5]); if (abs(s) < 40 && b < b1 + 7) CED[i % 3].push([x, y, z, r() * TAU, k]); else CFAR[i % 2].push([x, y - 0.4, z, r() * TAU, k * 1.1]); if (i % 400 === 399) yield; }

  // ---- the floor: moss where it is damp, brown litter, over it each tree's leaves in its own colour
  const GRID = new Map(); put.filter(p => p[3] !== undefined).forEach(p => { const i = floor(p[0] / 16), j = floor(p[1] / 16); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const k = (i + a) + ',' + (j + c); GRID.has(k) ? GRID.get(k).push(p) : GRID.set(k, [p]); } });
  const memo = new Map(), crown = (x, z) => { const key = x.toFixed(2) + ',' + z.toFixed(2); let v = memo.get(key); if (v) return v; let s = 0, h = 0, w = 1e-4; for (const p of GRID.get(floor(x / 16) + ',' + floor(z / 16)) || []) { const d = hypot(p[0] - x, p[1] - z) / p[4]; s = max(s, 1 - smooth((d - 0.55) / 1.05)); const e = Math.exp(-1.6 * d * d); h += p[3] * e; w += e; } memo.set(key, v = [s, w > 0.01 ? h / w : side(x, z).r < 0 ? 0.66 : 0.40, wet(x, z), F.shade(x, z)]); return v; };
  const moss = (x, z) => { const q = crown(x, z); return clamp(0.9 * smooth((wave(x, z, 0.15, 4) - 0.55) * 3.2) * (1 - 0.6 * q[0]) + 0.9 * smooth((5 - q[2]) / 4)); }, litter = (x, z) => clamp(0.45 + 0.6 * crown(x, z)[0] - 0.3 * smooth((3 - crown(x, z)[2]) / 3)), dim = (x, z) => { const q = crown(x, z); return (1 - 0.55 * q[3]) * (1 - 0.72 * smooth((0.7 - q[2]) / 1.3)); };
  const much = (x, z) => { const q = crown(x, z), g = W.gap(x, z); return (0.46 + 0.40 * wave(x, z, 0.21, 12) + 0.52 * q[0]) * (0.20 + 0.80 * smooth((g - 0.2) / 2.0)) * smooth((q[2] - 0.5) / 2.0); }, hueOf = (x, z) => 0.5 + 0.8 * (crown(x, z)[1] - 0.5), S = len * 0.72 + 270, x0 = M0.x - S / 2, z0 = M0.z - S / 2;
  for (const [step, hole] of [[1.6, (x, z) => side(x, z).d > 46], [5.4, (x, z) => side(x, z).d < 40]]) { const G = { x0, z0, w: Math.ceil(S / 5.4) * 5.4, d: Math.ceil(S / 5.4) * 5.4, step, h: step < 2 ? H : (x, z) => H(x, z) - 0.25, hole }; woodFloor(W, { ...G, litter, moss, light: dim, size: LIFE }); yield; carpet(W, { ...G, size: LIFE, hue: hueOf, much, light: dim }); yield; }

  // ---- the way: flagstones, over the water a bridge of logs
  const bA = bF - 0.85, bB = bF + 0.85; const FLAGS = { kind: 'stone', tint: 0x757474, line: 0xeae4d8, glow: 0.1 }; way(W, b0 - 3, bA, FLAGS); way(W, bA, bB, { kind: 'boards', tint: 0x745338, line: 0xf0c890, glow: 0.1 }); way(W, bB, b1 + 11, FLAGS); yield* logs(W, bA, bB, { low: pool - 1.4, seed }); yield;
  // the brook, and the pool: what stands over them lies in them, and in the pool the white of the fall
  brook(W, B, { wide: 5, trees: [0xb85a18, 0xa87c22, 0x8a2e14, 0x3c4a20], open: 0.40, deep: 0x14261e, clear: 0.55 }); const rip = still(W, { shore, y: pool, at: P0, to: dam, F }); yield;
  // (leaves that have come down on it: they gather along its edge and before the dam, and turn slowly with it)
  carpet(W, { x0: O.x - 12, z0: O.z - 30, w: 32, d: 40, step: 1, h: () => pool + 0.015, size: LIFE, drift: [-0.05, 0.09], hole: (x, z) => shore(x, z) > 0.6 || hypot(x - F.foot.x, z - F.foot.z) < 5.5, hue: (x, z) => 0.35 + 0.5 * wave(x, z, 0.21, 5), much: (x, z) => clamp(0.07 + 0.30 * smooth((shore(x, z) + 2.6) / 2.6) + 0.22 * smooth(1 - hypot(x - dam[0], z - dam[1]) / 7)) * smooth((hypot(x - F.foot.x, z - F.foot.z) - 6) / 5) }); yield;

  // ---- the trees
  for (const [x, y, z, ry, k, h] of NEAR) { W.add(maple({ ...KINDS[floor(r() * 3)], hue: h }), x, z, { y, ry, s: k, solid: [0.4 * k, 0.4 * k] }); yield; }
  { const by = new Map(), sort = (l, what, n) => l.forEach((p, i) => { const q = L.loc(p[0], p[2]), key = [what, i % n, p[5], what === 'far' ? 0 : floor(q.b / 9), q.d < 20 ? 1 : 0].join(); by.has(key) ? by.get(key).push(p) : by.set(key, [p]); }); sort(MIDDLE, 'middle', 2); sort(FAR, 'far', 3); for (const [key, l] of by) { const [what, i, h, , close] = key.split(','); if (what === 'far') W.many(farMaple(+i, 7, { hue: +h }), l, { shadow: false }); else plant(W, middleMaple({ ...KINDS[3 + +i], hue: +h }), l, { hard: false, shadow: close === '1' }); yield; } }
  { const by = new Map(); SMALL.forEach(p => { const k = p[5]; by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }); for (const [h, l] of by) plant(W, middleMaple({ ...YOUNG, hue: h }), l, { hard: false }); } yield;
  // (on the ledges of the rock a few that a bird has sown, leaning out)
  { const l = [], used = []; for (let i = 0; i < 400 && l.length < 11; i++) { const [s, y, d] = F.ledges[floor(r() * F.ledges.length)] || []; if (s === undefined || abs(s - F.at) < 6 || abs(s - F.at) > 52 || used.some(q => hypot(q[0] - s, q[1] - y) < 6.5)) continue; const p = F.spot(s, y, -0.5); used.push([s, y]); l.push([p[0], p[1] - 0.1, p[2], atan2(-F.n[1], F.n[0]) + (r() - 0.5), LIFE * (0.55 + 0.55 * r()), [0.34, 0.60, 0.72, 0.84][floor(r() * 4)]]); }
    for (const h of [0.34, 0.60, 0.72, 0.84]) { const q = l.filter(p => p[5] === h); if (q.length) plant(W, middleMaple({ ...YOUNG, lean: 0.8, hue: h }), q, { hard: false, shadow: false }); } }
  { const FERN = [fern({ seed: 1, kind: 'lacy', hue: 0.30 }), fern({ seed: 2, kind: 'sword', hue: 0.16 }), fern({ seed: 3, kind: 'lacy', hue: 0.80 })], A = [], G = [], free = (x, z, d) => put.every(p => hypot(p[0] - x, p[1] - z) > d + min(1, p[2] * 0.1)), set = (l, x, z, k, i) => l.push([x, low(x, z, 0.3) - 0.03, z, r() * TAU, k * LIFE, i]);
    for (let i = 0; i < 540; i++) { const b = b0 - 5 + r() * (b1 - b0 + 11), q = L.bank(b, r() < 0.42 ? -(3.4 + 17 * r() ** 1.3) : 3.4 + 40 * r() ** 1.1), k = floor(r() * 3); if (wave(q.x, q.z, 0.27, 17) < 0.46) continue; for (let j = 0, n = 1 + floor(3 * r()); j < n; j++) { const x = q.x + (r() - 0.5) * 3, z = q.z + (r() - 0.5) * 3; if (W.gap(x, z) > 2.7 && wet(x, z) > 0.8 && onWall(x, z) < -1.5 && free(x, z, 0.7)) set(A, x, z, 0.50 + 0.45 * r(), r() < 0.7 ? k : 1); } }
    for (let i = 0; i < 2000; i++) { const q = L.bank(b0 - 6 + r() * (b1 - b0 + 14), (r() < 0.6 ? -1 : 1) * (7 + 34 * r())), m = wave(q.x, q.z, 0.10, 23); if (m < 0.60 || W.gap(q.x, q.z) < 5 || wet(q.x, q.z) < 1.5 || onWall(q.x, q.z) > -2 && onWall(q.x, q.z) < 9 || !free(q.x, q.z, 0.8) || G.some(p => hypot(p[0] - q.x, p[2] - q.z) < 1.5)) continue; set(G, q.x, q.z, 0.8 + 0.5 * r(), i % 2); } yield;
    undergrowth(W, FERN, A, { shadow: false }); undergrowth(W, [1, 2].map(seed => sasa({ seed, hue: 0.17 })), G, { shadow: false }); } yield;
  CED.forEach((l, k) => { if (!l.length) return; const t = sugi({ ...OLD[k], colour: CEDAR }); t.getObjectByName('stem').material = litBark(); conifers(W, t, l); }); CFAR.forEach((l, k) => l.length && W.many(farConifer('sugi', k, 23, { colour: CEDAR }), l, { shadow: false })); yield;

  // ---- stones: the dam, along the brook and where it falls, great ones round the pool under the wall
  { const l = [[], [], [], [], []], lay = (x, z, k, up = 0.1) => { if (W.gap(x, z) > 1.7 + k && put.every(p => hypot(p[0] - x, p[1] - z) > 1.2 + k)) l[k > 0.9 ? floor(r() * 3) : 3 + floor(r() * 2)].push([x, low(x, z, 0.7 * k) + up * k, z, r() * TAU, k]); };
    for (const [x, z, dx, dz] of B.falls) { let u = -6; while (u < 6) { const k = 0.7 + 1.2 * r() ** 1.6; u += k * 0.8; if (abs(u) > 1.3 || r() < 0.35) { const a = (r() - 0.5) * 1.4; lay(x - dz * u + dx * a, z + dx * u + dz * a, k, 0.38); } u += k * (0.9 + 0.9 * r()); } }
    for (let i = 0, n = round(B.long * 1.0); i < n; i++) { const [x, z, dx, dz] = B.point(r() * B.long), u = (r() < 0.5 ? -1 : 1) * (2.6 + 3.6 * r()), k = 0.32 + 1.4 * r() ** 2.4; lay(x - dz * u, z + dx * u, k, 0.15); }
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 8 + 9 * r(), x = P0[0] + cos(a) * d, z = P0[1] + sin(a) * d, w = shore(x, z), back = F.behind(x, z); if (w > 3.5 || w < -1.6 || back > 1.5) continue; lay(x, z, (0.5 + 1.0 * r() ** 2) * (1 + 1.1 * smooth((back + 8) / 6)), 0.25); }
    for (let i = 0; i < 70; i++) { const q = L.bank(b0 - 5 + r() * (b1 - b0 + 12), r() < 0.6 ? -(7 + 20 * r()) : 7 + 7 * r()); if (F.behind(q.x, q.z) < -1) lay(q.x, q.z, 0.35 + 1.1 * r() ** 2); }
    l.forEach((p, i) => { if (!p.length) return; const m = mesh(once('brook stone shape' + i, () => crackGeo(31 + i * 5, i < 3 ? 14 : 9, i < 3 ? 7 : 6)), stoneMat(i)), o = new THREE.Group(); m.name = 'stone'; o.add(m); o.name = 'stone'; W.many(o, p, { shadow: i < 2 }); }); } yield;

  // ---- the air, and what answers a tap: more water over the edge, and a handful of leaves off the bough that hangs nearest before us
  const s0 = MAPLES[0].sun; { const l = []; for (let b = b0; b < b1; b += 3.4) { const q = L.bank(b + r() * 2, -10 + r() * 17); l.push([q.x, q.z, 2.2 + r() * 2.6, 20]); } W.add(shafts(l, { colour: 0xffe0a8, op: 0.15, lean: [s0.x / s0.y, s0.z / s0.y] }), 0, 0); }
  for (let b = b0 + 2; b < b1; b += 4.6) { const q = L.mid(b); falling(W, q.x, q.z, { wide: 34, high: 13, n: 26, hue: 0.5, size: LIFE, seed: b }); }
  const drop = flurry(W, { n: 22, wide: 1.5 * LIFE, size: LIFE, seed });
  { const l = [[-9, -17, 4.5, 34], [-3, -13, 3.5, 32], [4, -11, 3.0, 26], [-18, -22, 5.0, 32], [-28, -24, 4.5, 30]].map(([f, q, w, h]) => [...at(f, q), w, h]); W.add(shafts(l, { colour: 0xffe6bc, op: 0.20, lean: [s0.x / s0.y, s0.z / s0.y] }), 0, 0); }
  corners(b0, b1).forEach((c, i) => { let best = null, d1 = 1e9; for (const p of put) { if (p[3] === undefined) continue; const f = (p[0] - c.x) * S2 + (p[1] - c.z) * S2, d = hypot(p[0] - c.x, p[1] - c.z) + (f < 0 ? 12 : 0); if (d < d1) { d1 = d; best = p; } }
    const l = best ? hypot(best[0] - c.x, best[1] - c.z) : 1, k = best ? max(0, l - best[4] * 0.75) / l : 0, x = c.x + (best ? (best[0] - c.x) * min(k, 7 / l) : 0), z = c.z + (best ? (best[1] - c.z) * min(k, 7 / l) : 0), y = 5.2 + 1.6 * ((i * 0.618) % 1); W.onTap(c.beat, () => { F.go(); drop(x, y, z, best ? best[3] : 0.5); if (c.beat > bF - 7) rip(...on([5, -2, 9, 2][i % 4], [-10, -15, -12, -7.5][i % 4])); }); });
  horizon(W, M0.x, M0.z, 6, b0, b1); yield; return { L, H, F, NEAR, MIDDLE, FAR, SMALL, CED, CFAR };
}
// a bridge of logs under the way from beat a to b: two long ones carry it, a thinner one lies along each edge, posts stand in the water
function* logs(W, a, b, { low = -2.5, seed = 1 } = {}) {
  const S = sections(a, b), r = rng(seed * 7 + 3), wood = once('bridge logs', () => { const m = barkMat('sugi').clone(); m.name = 'bridge logs'; return m; }), tube = (pts, R, name, wob = 0.05) => { const n = 10, V = [], U = [], C = [], I = []; pts.forEach(([x, y, z], i) => { const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1, t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l], up = abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], sl = hypot(...s), u = s.map(v => v / sl), w = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], k = R * (1 + wob * sin(i * 1.7 + R * 40)); for (let j = 0; j <= n; j++) { const e = j / n * TAU, c = cos(e) * k, d = sin(e) * k; V.push(x + u[0] * c + w[0] * d, y + u[1] * c + w[1] * d, z + u[2] * c + w[2] * d); U.push(j / n * 1.2, i * 0.25); const g = 0.62 + 0.3 * r(); C.push(g, g, g); } });
    const m = n + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const p = i * m + j; I.push(p, p + m, p + 1, p + 1, p + m, p + m + 1); } for (const i of [0, pts.length - 1]) { const c = V.length / 3; V.push(...pts[i]); U.push(0.5, i * 0.25); C.push(1.1, 0.95, 0.78); for (let j = 0; j < n; j++) i ? I.push(c, i * m + j, i * m + j + 1) : I.push(c, j + 1, j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, wood, 0, 0, 0, true); o.receiveShadow = true; o.name = name; W.add(o); };
  for (const s of [-1, 1]) { const e = (q, w) => s < 0 ? q.lo + w : q.hi - w, pick = S.filter((_, i) => i % 2 === 0 || i === S.length - 1); tube(pick.map(q => { const [x, z] = toXZ(q.u, e(q, 0.34)); return [x, -0.60, z]; }), 0.30, 'bridge beam'); tube(pick.map(q => { const [x, z] = toXZ(q.u, e(q, 0.16)); return [x, 0.15, z]; }), 0.15, 'bridge edge');
    for (let i = 3; i < S.length - 2; i += 7) { const [x, z] = toXZ(S[i].u, e(S[i], 0.34)); tube([low, (low - 0.9) / 2, -0.88].map(y => [x, y, z]), 0.24, 'bridge post', 0.02); } }
  for (let i = 1; i < S.length; i += 4) { const [x, z] = toXZ(S[i].u, S[i].lo - 0.12), [u, v] = toXZ(S[i].u, S[i].hi + 0.12); tube([[x, -0.16, z], [(x + u) / 2, -0.16, (z + v) / 2], [u, -0.16, v]], 0.13, 'bridge bearer', 0.02); } yield;
}
// the pool: a level sheet as far as its shore goes. What stands round it lies in it, the fall as a long white streak. Gives back rip(x, z): something drops into it there, and the
// round wave runs through the mirror picture
function still(W, { shore, y, at: [x0, z0], to, F }) {
  const n = 44, step = 1.0, V = [], I = [], id = new Map(), v = (i, j) => { const k = i * 200 + j; if (!id.has(k)) { id.set(k, V.length / 3); V.push(x0 + i * step, y, z0 + j * step); } return id.get(k); }, end = [to[0], to[1]], a = [x0 - end[0], z0 - end[1]], l = hypot(...a);
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step; if (shore(x, z) > 2.6 || ((x - end[0]) * a[0] + (z - end[1]) * a[1]) / l < -0.4) continue; I.push(v(i, j), v(i, j + 1), v(i + 1, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)); }
  const L = { long: 1, falls: [], cuts: [], yAt: () => y, point: () => [x0, z0, 1, 0] }, o = brook(W, L, { wide: 2, trees: [0x7a2c14, 0xb8601a, 0x3a3230, 0x2c3a2c], open: 0.30, deep: 0x14322c, clear: 0.6, name: 'pool' }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeBoundingSphere(); o.geometry = g; const m = o.material, R = held(Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, -99))), st = held({ n: 0 }); Object.assign(m.uniforms, { pfA: { value: new THREE.Vector4(F.foot.x, F.foot.z, F.n[0], F.n[1]) }, pfH: { value: F.high }, pfR: { value: R } });
  // the wall behind it is a dark mirror picture, and in it the fall hangs head down, broken by the waves; red shrubs glow along its foot. Where it strikes the water is white and runs out in arcs
  const KEY = 'gl_FragColor', i0 = m.fragmentShader.lastIndexOf(KEY); m.fragmentShader = (m.fragmentShader.slice(0, i0) + `{ vec2 d0 = pfA.xy - vW.xz; float dn = dot(r.xz, -pfA.zw), away = dot(d0, -pfA.zw), T0 = away / max(dn, 0.02), near0 = exp(-length(d0) / 7.0); vec2 wob = vec2(texture2D(skN, vW.xz * 0.060 + vec2(skT * 0.021, -skT * 0.030)).r, texture2D(skN, vW.xz * 0.27 + vec2(-skT * 0.050, skT * 0.036)).b) - 0.5;
      float rise = 0.0; for (int i = 0; i < 5; i++) { vec2 e = vW.xz - pfR[i].xy; float age = skT - pfR[i].z, l = length(e), w = l - 0.2 - 2.1 * age, k = step(0.0, age) * sin(w * 3.6) * exp(-w * w * 1.1) * exp(-age * 0.75) * smoothstep(0.0, 0.25, age); wob += e / max(l, 0.05) * k * 0.30; rise += k; }
      if (dn > 0.02) { vec2 h = r.xz * T0 - d0; float hs = dot(h, vec2(pfA.w, -pfA.z)) + wob.x * 4.5 + wob.y * (2.6 + 3.0 * near0), hy = r.y * T0 * (1.0 + 0.5 * wob.y); float on = 1.0 - smoothstep(pfH * 0.9, pfH * 1.05, hy);
      vec3 rock = mix(mix(vec3(0.020, 0.030, 0.030), vec3(0.110, 0.115, 0.125), smoothstep(0.25, 0.75, texture2D(skN, vec2(hs * 0.031, hy * 0.044)).a + 0.25 * wob.y)), vec3(0.055, 0.065, 0.072), smoothstep(0.30, 0.75, r.y)); float shrub = smoothstep(0.40, 0.62, texture2D(skN, vec2(hs * 0.047 + 0.3, 0.2)).b + 0.35 * wob.x) * smoothstep(9.0, 2.0, hy); rock = mix(rock, vec3(0.36, 0.055, 0.020), shrub * 0.8);
      float w0 = mix(3.6, 1.2, smoothstep(0.0, pfH * 0.6, hy)), white = smoothstep(w0 + 1.4, w0 - 1.6, abs(hs)) * (0.55 + 0.9 * texture2D(skN, vec2(hs * 0.13, vW.x * 0.09 + vW.z * 0.09 + skT * 0.06)).b) * smoothstep(0.0, 0.22, 0.30 + wob.y + 0.6 * near0); c = mix(c, mix(rock, vec3(0.66, 0.76, 0.88), clamp(white * white, 0.0, 1.0) * 0.72), on * smoothstep(0.02, 0.10, dn)); }
      c = mix(vec3(0.022, 0.066, 0.056) * (1.0 + 0.9 * wob.x + 0.6 * wob.y), c, clamp(f * 1.9 + 0.30, 0.0, 1.0));          // (looking straight down one sees into it, green and deep)
      float ln = length(d0), arc = texture2D(skN, vec2(atan(d0.y, d0.x) * 1.3, ln * 0.16 - skT * 0.11)).b * 0.6 + texture2D(skN, vW.xz * 0.31 + skT * 0.05).r * 0.5, foam = smoothstep(0.62, 0.86, arc + 0.85 * exp(-ln / 3.0) - 0.022 * ln); c = mix(c, vec3(0.80, 0.88, 0.96), foam * (0.85 * exp(-ln / 4.0) + 0.04)); c = c * (1.0 + 0.55 * rise) + vec3(0.09, 0.11, 0.13) * max(rise, 0.0); }
    ` + m.fragmentShader.slice(i0)).replace('void main() {', 'uniform vec4 pfA; uniform float pfH; uniform vec3 pfR[5];\nvoid main() {'); return (x, z) => { R[st.n++ % 5].set(x, z, SKY.t.value); };
}

// ---------------------------------------------------------------- the old cedars
// under the crowns it is still early: cool and green; the low sun stands where the way is going, in thin golden mist, and comes in between the stems in long beams
const [G0, G1] = GROVE;
export const CEDARS = [{ ...G0, con: 1.22, exposure: 1.14, sun: { ...G0.sun, colour: 0xffdfa8, k: 6.0 }, bloom: 0.5, film: { ...G0.film, zen: 0x78b0c4, mid: 0xb9d6cc, hor: 0xfff0cc, lit: 0xfffdf4, sh: 0xcfe0d4, sunC: 0xffe2a4, cum: 0.0, high: 0.25, flare: 0.5 } }, { ...G1 }];

// Beams of light. list: [x, z, how wide, how high, how strong, how much of that from the beginning on (0..1), the direction of its breadth in degrees], ...; lean: as for shafts().
// lit(i): that one comes down, bright at first, and some of it stays. (A beam that runs through stems would end at each in a hard line: each one lies as deep in the picture as its foot)
function rays(W, list, { colour = 0xffe6b0, lean }) {
  const n = list.length, V = [], U = [], J = [], F = [], I = [], own = list.map(([, , , , k, o = 0]) => k * o), K = held(new Float32Array(own)), on = held(new Float32Array(n).fill(1e6)), now = held({ b: 0 });
  list.forEach(([x, z, w, h, , , a = 135], j) => { const e = a * PI / 180, rx = cos(e) * w / 2, rz = sin(e) * w / 2, dx = lean[0] * h, dz = lean[1] * h, m = j % 2; V.push(x - rx, 0, z - rz, x + rx, 0, z + rz, x + rx * 0.8 + dx, h, z + rz * 0.8 + dz, x - rx * 0.8 + dx, h, z - rz * 0.8 + dz); U.push(m, 0, 1 - m, 0, 1 - m, 1, m, 1); for (let i = 0; i < 4; i++) { J.push(j); F.push(x + lean[0] * 2, 2, z + lean[1] * 2); } I.push(j * 4, j * 4 + 1, j * 4 + 2, j * 4, j * 4 + 2, j * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(J, 1)); g.setAttribute('aFoot', new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshBasicMaterial({ map: shafts([[0, 0, 1, 1]]).children[0].material.map, color: colour, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.name = 'beams'; m.customProgramCacheKey = () => 'beams' + n;
  m.onBeforeCompile = (s) => { s.uniforms.uK = { value: K }; s.vertexShader = `attribute float aJ; attribute vec3 aFoot; uniform float uK[${n}]; varying float vK;\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = uK[int(aJ + 0.5)];').replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 f = projectionMatrix * modelViewMatrix * vec4(aFoot, 1.0); if (f.w > 1.0) gl_Position.z = f.z / f.w * gl_Position.w; }'); s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'if (vK < 0.002) discard; outgoingLight *= vK;\n#include <opaque_fragment>'); };
  const o = new THREE.Mesh(g, m); o.name = 'beams'; o.renderOrder = 7; W.add(o); W.each((b) => { now.b = b; for (let i = 0; i < n; i++) { const t = b - on[i]; K[i] = max(own[i], t < 0 ? 0 : list[i][4] * smooth(t / 0.55) * (0.42 + 0.58 * Math.exp(-t / 2.6))); } });
  return (i) => { if (on[i] > now.b) on[i] = now.b; };
}

export function* cedars(W, b0, b1, { seed = 2 } = {}) {
  const r = rng(seed * 17 + 4), L = midline(b0, b1, { w: 5 }), M0 = L.mid((b0 + b1) / 2), cs = corners(b0 + 1, b1 + 3), runs = cs.slice(1).map((c, i) => ({ c, b: cs[i].beat, long: c.beat - cs[i].beat })).filter(q => q.c.dir === 'A').sort((p, q) => q.long - p.long);
  // Two things one comes to. The oldest tree of the wood: the longest straight piece to the left runs right at its foot, and there the way turns off. And at the end two giants
  // with a rope of straw between them, across the last straight piece, the sun behind it: who goes through under it is on the god's side, and there the next place begins
  const c = runs.find(q => q.c.beat < b1 - 6).c, bG = b1 - 0.9, G = posAt(bG), tree = { x: c.x + 8.6, z: c.z - 2.6 }, fine = 40, half = (s, w) => { let q = 5.6; while (q < 11 && W.gap(G.x, G.z + s * q) < w * 1.32 + 0.5) q += 0.1; return G.z + s * q; };
  const OLDEST = [tree.x, tree.z, { seed: 6, girth: 1.6, height: 42, moss: 1.4, roots: 0.62, fine }, 1.0, LIFE], LEFT = [G.x + 0.5, half(-1, 1.25 * LIFE), { seed: 4, girth: 1.25, height: 40, moss: 1.3, roots: 0.7, fine }, 2.1, LIFE], RIGHT = [G.x - 0.3, half(1, 1.15 * LIFE), { seed: 1, girth: 1.15, height: 38, moss: 1.2, roots: 0.7, fine }, 0.7, LIFE];
  // (nothing else may stand between us and them, and no bamboo grass before the oldest one's foot)
  const eyes = []; for (const tall of [false, true]) { for (let b = c.beat + 3; b < bG; b += 0.5) eyes.push([poseAt(focusAt(b, tall), 0, b, tall).p, G.x, G.z, 9]); for (let b = c.beat - 6; b < c.beat; b += 0.5) eyes.push([poseAt(focusAt(b, tall), 0, b, tall).p, tree.x, tree.z, 5]); }
  const free = (x, z, w) => !w ? hypot(x - tree.x, z - tree.z) > 11 || (x - tree.x) + (z - tree.z) > 2 : eyes.every(([p, X, Z, wide]) => { const dx = X - p[0], dz = Z - p[2], l = hypot(dx, dz), t = ((x - p[0]) * dx + (z - p[2]) * dz) / (l * l), d = abs((x - p[0]) * dz - (z - p[2]) * dx) / l; return t < 0.03 || t > 1.02 || d > wide * t + w + 0.6; });
  const level = (CHART.signs || []).filter(q => q.at > b0 - 2 && q.at < b1 + 2).map(q => { const p = posAt(q.at); return [p.x + S2 * (q.forward - q.right), p.z + S2 * (q.forward + q.right), 2.4]; });
  const { H, old } = yield* cedaravenue(W, b0, b1, { seed, girth: 0.95, off: 9.4, free, level, beams: 0, stand: [OLDEST, LEFT, RIGHT] });
  // (the flagstones the pilgrims laid, sunk in and gone green)
  way(W, b0 - 3, b1 + 11, { kind: 'stone', tint: 0x676a56, line: 0xe9dfc2, glow: 0.10 }); horizon(W, M0.x, M0.z, 6, b0, b1 + 1.5, { haze: 1.2 }); yield;

  // ---- the ropes. Whoever goes by below stirs them
  const ring = strawRing({ at: stemAt(old[0], 5.4), y: 5.4, face: [-0.86, -0.51], thick: 0.30, papers: 5, size: 1.05, seed }), rope = strawRope({ a: stemAt(old[1], 9.2), b: stemAt(old[2], 9.2), y: 9.2, sag: 1.9, thick: 0.50, papers: 5, tassels: 4, seed: seed + 1 });
  W.add(ring); W.add(rope); const gust = (b, at) => Math.exp(-(((b - at) / 0.9) ** 2)); W.each((b, dt, t) => { ring.userData.move(t, 0.6 * gust(b, c.beat + 0.3)); rope.userData.move(t, gust(b, bG + 0.2)); }); yield;

  // ---- what answers a tap: one beam after the other comes down through the crowns ahead, first beside the way and round the old tree, at the end all of them about the rope.
  // A few faint ones are there from the beginning
  const s0 = CEDARS[0].sun, lean = [s0.x / s0.y, s0.z / s0.y], taps = corners(b0, b1 - 1).filter(q => q.beat > b0 + 0.3), air = motes(W, { colour: 0xfff0c0, seed: 6, size: 0.06, n: 30, op: 0.8, drift: [0.10, 0.03, 0.06] });
  const spots = taps.map((q, i) => { const u = (i * 0.618) % 1, v = (i * 0.382 + 0.2) % 1; if (q.beat > c.beat + 5) { const s = i % 2 ? 1 : -1; return [G.x - 8 + 26 * v, G.z + s * (4.6 + 6.5 * u), 2.0 + 2.6 * v, 26, 0.15, 0, 112]; } if (q.beat > c.beat - 4.5 && q.beat < c.beat + 0.5) return [tree.x - 5 + 12 * v, tree.z - 5 - 9 * u, 2.4 + 2.4 * u, 26, 0.22, 0, 122]; const p = L.bank(min(q.beat + 2.8, b1), -(6.5 + 9 * u)); return [p.x, p.z, 1.8 + 2.4 * v, 26, 0.20, 0, 130]; });
  for (let b = b0; b < b1; b += 3.1) { const p = L.bank(b + 1.4 * r(), -8 + 15 * r()); spots.push([p.x, p.z, 1.6 + 2.6 * r(), 26, 0.10, 1, 135]); }
  const lit = rays(W, spots, { colour: 0xffe2a8, lean }); taps.forEach((q, i) => { const [x, z] = spots[i], y = H(x, z); W.onTap(q.beat, () => { lit(i); air.burst(x + lean[0] * 1.5, y + 1.6, z + lean[1] * 1.5, 7); }); });
  // a few red leaves have come along from the valley below
  { const q = L.mid(b0 + 1); falling(W, q.x, q.z, { wide: 26, high: 12, n: 14, hue: 0.8, size: LIFE, seed: 5 }); }
  yield; return { L, H, G, tree, rope, old };
}

// A stand-in for the stretches that are not laid out yet, so that the chart can be played through: bare ground and the way.
export function bare(W, b0, b1, colour, kind) {
  const a = posAt(b0), b = posAt(b1), o = mesh(new THREE.PlaneGeometry(hypot(b.x - a.x, b.z - a.z) + 500, 500).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 1 }), 0, 0, 0, false);
  o.receiveShadow = true; o.name = 'bare ground'; W.add(o, (a.x + b.x) / 2, (a.z + b.z) / 2, { y: -0.02, ry: -Math.atan2(b.z - a.z, b.x - a.x) }); way(W, b0 - 1, b1, { kind });
}
export function* climb(W, b0, b1) { bare(W, b0, b1, 0x8a5a3a, 'earth'); }
