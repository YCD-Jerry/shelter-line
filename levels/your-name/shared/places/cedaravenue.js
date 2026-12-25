// The way up to a mountain shrine between two rows of cedars that were planted four hundred years ago, after the real ones (the approach at Togakushi, the
// old pilgrims' road through the Kii mountains): stems as thick as a room is wide, close to the way, one after the other into the distance; behind them the
// younger wood, dark; moss and fallen needles, roots across the edge of the path; morning light that comes in low between the stems.
//
//   place('avenue', b0, [[b0, ...GROVE]], (W) => cedaravenue(W, b0, b1, {}))
//     seed     another avenue
//     girth    how thick the old ones are (half across, breast high, real metres)
//     off      metres from the way's middle line to the middle of a stem
//     trees    set by hand: [[beat, metres to the right of the middle line, { seed, girth, ... } (oldcedar.js), turn, scale], ...]; the others keep clear of them
//     stand    the same by spots of the world: [[x, z, { seed, girth, ... }, turn, scale], ...]
//     free     (x, z, w) => false where none of the others may stand (w: half as wide as its foot, 0 for bamboo grass)
//     level    [[x, z, metres], ...]: round these spots the ground is as level as the way (for a sign that lies there)
//     beams    how strong the light between the stems is (0: none)
// Returns { L, H, old }: the middle line, the height of the ground, and the old trees as they stand there (first those of `stand`, then `trees`)
import * as THREE from 'three';
import { oldCedar } from 'models/oldcedar.js';
import { own, wave, rng, clamp, smooth, TAU } from './land.js';
import { woodFloor } from 'models/woodfloor.js';
import { fern, sasa, undergrowth } from 'models/undergrowth.js';
import { sugi, conifers, farConifer } from './conifers.js';
import { shafts } from '../engine/skies.js';
import { motes } from './air.js';
import { light } from './lights.js';
import { LIFE } from './size.js';

// half past seven on a summer morning: the sun low ahead on the left, green light from all sides, thin haze between the stems further off
const [N0, F0] = light.noon;
export const GROVE = [{ ...N0, con: 1.20, exposure: 1.16, sat: 1.04, sun: { colour: 0xffe9bc, k: 5.6, line: 4.2, x: 34, z: 15, y: 24 }, sky: 0xb2d2cc, ground: 0x6a6038, hemi: 1.08, air: 0xa9cfc4, top: 0x5f9cb4, bloom: 0.45, fog: [34, 330] }, { ...F0, shade: [0.97, 1.0, 0.94], shadeK: 0.7, lift: 0.32, cloud: 0.0, dap: 1.0, rim: [1, 0.93, 0.74], rimK: 0.8 }];
const YOUNG = [{ seed: 1, height: 27, bole: 0.46, girth: 0.42, wide: 2.9 }, { seed: 2, height: 25, bole: 0.50, girth: 0.36, wide: 2.6 }, { seed: 3, height: 29, bole: 0.44, girth: 0.50, wide: 3.1 }], OLD = [1, 2, 4, 6], ROOFED = 0.88;

export function* cedaravenue(world, b0, b1, { seed = 1, girth = 0.95, off = 9.4, trees = [], stand = [], free: open = () => true, level = [], beams = 1 } = {}) {
  const { W, B0, B1, midline } = own(world, b0, b1, 0), r = rng(seed * 23 + 8), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82;
  const S = len * 0.72 + 240, x0 = MID.x - S / 2, z0 = MID.z - S / 2, ends = [[L.mid(B0 - 13), -1], [L.mid(B1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  // the path has been worn down by feet; the wood stands a step higher on both sides; on the left it goes on up, on the right it dips and rises again further off
  const known = new Map(), H = (x, z) => { const key = Math.round(x * 20) * 65536 + Math.round(z * 20); let h = known.get(key); if (h === undefined) { const q = side(x, z), u = q.r, d = Math.abs(u), g = (q.d < 34 ? smooth((W.gap(x, z) - 2.0) / 5.0) : 1) * level.reduce((k, [X, Z, w]) => k * smooth((Math.hypot(x - X, z - Z) - w) / 3.5), 1), m = wave(x, z, 0.17, 5), f = wave(x, z, 0.47, 2); known.set(key, h = g && g * (0.28 + 0.55 * m + 0.22 * (f - 0.5) + (u < 0 ? 0.24 * Math.max(0, Math.min(d, 90) - 15) : 0.36 * Math.max(0, Math.min(d, 110) - 38) - 0.09 * Math.max(0, Math.min(d, 38) - 15)) * (0.7 + 0.6 * wave(x, z, 0.05, 3)))); } return h; };

  // ---- where they stand
  const put = [], GIANT = [], far = (x, z, d) => put.every(p => Math.hypot(p[0] - x, p[1] - z) > d + p[2]), low = (x, z, w) => Math.min(H(x - w, z), H(x + w, z), H(x, z - w), H(x, z + w));
  for (const [x, z, o, turn = 0, k = LIFE] of [...stand, ...trees.map(([b, s, ...q]) => { const p = L.bank(b, s); return [p.x, p.z, ...q]; })]) { const w = (o.girth ?? girth) * k; put.push([x, z, w * 1.6]); GIANT.push([x, low(x, z, w * 1.3), z, turn, k, o]); }
  for (const s of [-1, 1]) for (let b = B0 - 6 + (s > 0 ? 0.9 : 0); b < B1 + 9; b += 1.55 + 0.75 * r()) { const k = LIFE * (0.82 + 0.34 * r()), w = girth * k, q = [0, 0.35, -0.35, 0.7, -0.7].flatMap(db => [0, 1.2, 2.6, 4.2].map(dr => [db, dr])).map(([db, dr]) => L.bank(b + db, s * (off + dr + 1.2 * r()))).find(p => W.gap(p.x, p.z) > w * 1.75 + 1.6 && far(p.x, p.z, w * 1.6) && open(p.x, p.z, w * 1.3) && W.clear(p.x, p.z, { hw: w * 1.25, H: 40, y: H(p.x, p.z) })); if (!q || r() < 0.06) continue; put.push([q.x, q.z, w * 1.6]); GIANT.push([q.x, low(q.x, q.z, w * 1.3), q.z, r() * TAU, k, { seed: OLD[Math.floor(r() * 4)] }]); } yield;
  const T = [[], [], [], [], [], []], C = [[], []]; for (let i = 0; i < 1500 * Math.max(1, len / 110); i++) { const b = B0 - 8 + r() * (B1 - B0 + 20), d = off + 7 + 62 * r() ** 1.25, s = r() < 0.5 ? -d : d, q = L.bank(b, s); if (!open(q.x, q.z, 0.8) || !far(q.x, q.z, d < 30 ? 2.6 : 1.5)) continue; const k = LIFE * (0.72 + 0.4 * r()), y = low(q.x, q.z, 0.9) - 0.1; if (d < 30 && !W.clear(q.x, q.z, { hw: 0.9 * k, H: 24 * k, y })) continue; put.push([q.x, q.z, 1.6]); if (d < 30) T[i % 3 + (d < 21 ? 0 : 3)].push([q.x, y, q.z, r() * TAU, k]); else C[i % 2].push([q.x, y - 0.3, q.z, r() * TAU, k * 1.05]); if (i % 300 === 299) yield; }
  for (let i = 0; i < 420 * Math.max(1, len / 110); i++) { const q = L.bank(B0 - 8 + r() * (B1 - B0 + 20), -(off + 62 + 40 * r())); if (!far(q.x, q.z, 2.0)) continue; put.push([q.x, q.z, 1.6]); C[i % 2].push([q.x, low(q.x, q.z, 0.9) - 0.4, q.z, r() * TAU, LIFE * (0.80 + 0.4 * r())]); }      // (up the slope on the left it goes on further)

  // ---- the floor: fallen twigs, brown and red, thickest under the trees; moss where nobody walks and the old stems keep it damp; the way trodden bare between
  const stems = new Map(); for (const p of GIANT) { const i = Math.floor(p[0] / 12), j = Math.floor(p[2] / 12); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const k = (i + a) + ',' + (j + c); stems.has(k) ? stems.get(k).push(p) : stems.set(k, [p]); } }
  const foot = (x, z) => { let s = 0; for (const p of stems.get(Math.floor(x / 12) + ',' + Math.floor(z / 12)) || []) s = Math.max(s, 1 - Math.hypot(p[0] - x, p[2] - z) / (5.6 * (p[5].girth ?? girth) * p[4])); return s; };
  const moss = (x, z) => clamp(0.95 * smooth((wave(x, z, 0.13, 4) - 0.42) * 3.4) + 0.95 * smooth(foot(x, z) * 1.5)), litter = (x, z) => clamp(0.30 + 0.75 * smooth((wave(x, z, 0.10, 8) - 0.34) * 2.6) - 0.35 * smooth(foot(x, z) * 1.3)), path = (x, z) => smooth((4.3 - W.gap(x, z)) / 2.4);
  for (const [step, hole] of [[1.5, (x, z) => side(x, z).d > 42], [5, (x, z) => side(x, z).d < 37]]) { woodFloor(W, { x0, z0, w: Math.ceil(S / 5) * 5, d: Math.ceil(S / 5) * 5, step, h: step < 2 ? H : (x, z) => H(x, z) - 0.3, hole, litter, moss, path: step < 2 ? path : () => 0, light: (x, z) => 1 - 0.62 * smooth((foot(x, z) - 0.45) / 0.4), size: LIFE, roof: ROOFED }); yield; }

  // ---- what grows there: ferns about the old roots and along the edge of the way, in groups; behind them bamboo grass in drifts
  { const FERN = [fern({ seed: 1, kind: 'lacy', shade: ROOFED }), fern({ seed: 2, kind: 'sword', shade: ROOFED }), fern({ seed: 3, kind: 'crown', shade: ROOFED })], F = [], B = [], free = (x, z, d) => put.every(p => Math.hypot(p[0] - x, p[1] - z) > d + p[2] * 0.62), set = (l, x, z, k, i) => level.every(([X, Z, w]) => Math.hypot(X - x, Z - z) > w + 1.4) && l.push([x, low(x, z, 0.3) - 0.03, z, r() * TAU, k * LIFE, i]);
    for (const [x, , z, , k, o] of GIANT) { const w = (o.girth ?? girth) * k; for (let i = 0, n = 2 + Math.floor(5 * r()), a = r() * TAU; i < n; i++) { a += 0.5 + 0.8 * r(); const q = w * (1.75 + 0.9 * r()), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (W.gap(X, Z) > 3.3) set(F, X, Z, 0.62 + 0.5 * r(), r() < 0.55 ? 1 : 0); } }
    for (let b = B0 - 6; b < B1 + 8; b += 1.0 + 1.6 * r()) for (const s of [-1, 1]) { if (r() < 0.35) continue; const at = L.bank(b, s * (4.6 + 3.2 * r())), i = Math.floor(r() * 3); for (let j = 0, n = 1 + Math.floor(4 * r()); j < n; j++) { const X = at.x + (r() - 0.5) * 3.2, Z = at.z + (r() - 0.5) * 3.2; if (W.gap(X, Z) > 3.1 && free(X, Z, 0.5)) set(F, X, Z, 0.6 + 0.55 * r(), r() < 0.8 ? i : 1); } }
    for (let i = 0, n = Math.round(2600 * Math.max(1, len / 110)); i < n; i++) { const d = 9.5 + 36 * r() ** 1.2, q = L.bank(B0 - 8 + r() * (B1 - B0 + 20), r() < 0.5 ? -d : d), m = wave(q.x, q.z, 0.085, 21); if (m < 0.47 || W.gap(q.x, q.z) < 6 || !open(q.x, q.z, 0) || !free(q.x, q.z, 0.5)) { if (m < 0.42 && r() < 0.16 && W.gap(q.x, q.z) > 5 && free(q.x, q.z, 0.4)) set(F, q.x, q.z, 0.7 + 0.5 * r(), Math.floor(r() * 3)); continue; } if (B.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < 1.25)) continue; set(B, q.x, q.z, (0.75 + 0.45 * r()) * (0.75 + 0.5 * smooth((m - 0.45) * 5)), i % 2); if (i % 500 === 499) yield; }
    undergrowth(W, FERN, F, { shadow: true }); undergrowth(W, [1, 2].map(seed => sasa({ seed, shade: ROOFED })), B); } yield;

  // ---- the trees
  // (no root lies across the way or on a sign: each tree stands turned so that the most of its own run past them, and those that still would are not there. The ones set by hand stay as they were set)
  const across = (t, x, z, k, ry) => { const c = Math.cos(ry), s = Math.sin(ry), bad = new Set(); for (const [u, v, w, nr] of t.userData.roots) { const X = x + k * (u * c + v * s), Z = z + k * (v * c - u * s); if (W.gap(X, Z) < 1.7 + w * k || level.some(([a, b, d]) => Math.hypot(X - a, Z - b) < d + 1.2 + w * k)) bad.add(nr); } return [...bad]; };
  const set1 = stand.length + trees.length, old = []; for (const [n, [x, y, z, ry, k, o]] of GIANT.entries()) { const g = (o.girth ?? girth) * k * 1.35, set = { girth, colour: 0x24573f, ...o }; let t = oldCedar(set), best = null; for (let i = 0; i < (n < set1 ? 1 : 24) && !(best && !best.bad.length); i++) { const a = ry + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU / 24, bad = across(t, x, z, k, a); if (!best || bad.length < best.bad.length) best = { a, bad }; } if (best.bad.length) t = oldCedar({ ...set, without: best.bad }); old.push(W.add(t, x, z, { y: y - 0.05, ry: best.a, s: k, solid: [g, g] })); yield; }
  T.forEach((l, k) => l.length && conifers(W, sugi({ ...YOUNG[k % 3], colour: 0x2a6048, rich: k < 3 ? 1 : 0.55, near: k < 3 ? 34 : 14 }), l)); C.forEach((l, k) => W.many(farConifer('sugi', k, 24, { bare: true, colour: 0x2f6650 }), l, { shadow: false })); yield;

  // ---- light between the stems, and dust in it
  const s0 = GROVE[0].sun, l = []; for (let b = B0; b < B1; b += 2.6) { const q = L.bank(b + r() * 1.4, -8 + r() * 15); l.push([q.x, q.z, 1.6 + r() * 2.6, 26]); } if (beams) W.add(shafts(l, { colour: 0xfff0c0, op: 0.17 * beams, lean: [s0.x / s0.y, s0.z / s0.y] }), 0, 0); motes(W, { colour: 0xfff4c8, seed: 4, size: 0.05, n: 90, op: 0.7, drift: [0.10, 0.03, 0.06] });
  yield; return { L, H, old };
}
