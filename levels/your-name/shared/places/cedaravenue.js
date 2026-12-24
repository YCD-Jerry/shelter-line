// The way up to a mountain shrine between two rows of cedars that were planted four hundred years ago, after the real ones (the approach at Togakushi, the
// old pilgrims' road through the Kii mountains): stems as thick as a room is wide, close to the way, one after the other into the distance; behind them the
// younger wood, dark; moss and fallen needles, roots across the edge of the path; morning light that comes in low between the stems.
//
//   place('avenue', b0, [[b0, ...GROVE]], (W) => cedaravenue(W, b0, b1, {}))
//     seed     another avenue
//     girth    how thick the old ones are (half across, breast high, real metres)
//     off      metres from the way's middle line to the middle of a stem
//     trees    set by hand: [[beat, metres to the right of the middle line, { seed, girth, ... } (oldcedar.js), turn, scale], ...]; the others keep clear of them
//     free     (x, z) => false where none of the others may stand
// Returns { L, H }: the middle line and the height of the ground
import * as THREE from 'three';
import { oldCedar } from 'models/oldcedar.js';
import { own, sheet, wave, rng, clamp, lerp, smooth, TAU } from './land.js';
import { swardMat } from './sward.js';
import { sugi, conifers, farConifer } from './conifers.js';
import { shafts } from '../engine/skies.js';
import { motes } from './air.js';
import { way } from './way.js';
import { light } from './lights.js';
import { LIFE } from './size.js';

// half past seven on a summer morning: the sun low ahead on the left, green light from all sides, thin haze between the stems further off
const [N0, F0] = light.noon;
export const GROVE = [{ ...N0, con: 1.20, exposure: 1.16, sat: 1.04, sun: { colour: 0xffe9bc, k: 5.6, line: 4.2, x: 34, z: 15, y: 24 }, sky: 0xa6d2cc, ground: 0x53603a, hemi: 0.92, air: 0xa9cfc4, top: 0x5f9cb4, bloom: 0.45, fog: [34, 330] }, { ...F0, shade: [0.86, 1.0, 1.02], shadeK: 0.7, lift: 0.25, cloud: 0.0, dap: 1.0, rim: [1, 0.93, 0.74], rimK: 0.8 }];
const YOUNG = [{ seed: 1, height: 27, bole: 0.46, girth: 0.42, wide: 2.9 }, { seed: 2, height: 25, bole: 0.50, girth: 0.36, wide: 2.6 }, { seed: 3, height: 29, bole: 0.44, girth: 0.50, wide: 3.1 }], OLD = [1, 2, 4, 6];

export function* cedaravenue(world, b0, b1, { seed = 1, girth = 0.95, off = 9.4, trees = [], free: open = () => true } = {}) {
  const { W, B0, B1, midline } = own(world, b0, b1, 0), r = rng(seed * 23 + 8), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82;
  const S = len * 0.72 + 240, x0 = MID.x - S / 2, z0 = MID.z - S / 2, ends = [[L.mid(B0 - 13), -1], [L.mid(B1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  // the path has been worn down by feet; the wood stands a step higher on both sides, and on the left it goes on up
  const known = new Map(), H = (x, z) => { const key = Math.round(x * 20) * 65536 + Math.round(z * 20); let h = known.get(key); if (h === undefined) { const q = side(x, z), u = q.r, d = Math.abs(u), g = q.d < 34 ? smooth((W.gap(x, z) - 1.9) / 3.6) : 1, m = wave(x, z, 0.17, 5), f = wave(x, z, 0.47, 2); known.set(key, h = g && g * (0.75 + 0.5 * m + 0.25 * (f - 0.5) + (u < 0 ? 0.30 : -0.10) * Math.max(0, Math.min(d, 90) - 15) * (0.7 + 0.6 * wave(x, z, 0.05, 3)))); } return h; };

  // ---- where they stand
  const put = [], GIANT = [], far = (x, z, d) => put.every(p => Math.hypot(p[0] - x, p[1] - z) > d + p[2]), low = (x, z, w) => Math.min(H(x - w, z), H(x + w, z), H(x, z - w), H(x, z + w));
  for (const [b, s, o, turn = 0, k = LIFE] of trees) { const q = L.bank(b, s), w = (o.girth ?? girth) * k; put.push([q.x, q.z, w * 1.6]); GIANT.push([q.x, low(q.x, q.z, w * 1.3), q.z, turn, k, o]); }
  for (const s of [-1, 1]) for (let b = B0 - 6 + (s > 0 ? 0.9 : 0); b < B1 + 9; b += 1.55 + 0.75 * r()) { const k = LIFE * (0.82 + 0.34 * r()), w = girth * k, q = [0, 0.35, -0.35, 0.7, -0.7].flatMap(db => [0, 1.2, 2.6, 4.2].map(dr => [db, dr])).map(([db, dr]) => L.bank(b + db, s * (off + dr + 1.2 * r()))).find(p => W.gap(p.x, p.z) > w * 1.75 + 1.6 && far(p.x, p.z, w * 1.6) && open(p.x, p.z) && W.clear(p.x, p.z, { hw: w * 1.25, H: 40, y: H(p.x, p.z) })); if (!q || r() < 0.06) continue; put.push([q.x, q.z, w * 1.6]); GIANT.push([q.x, low(q.x, q.z, w * 1.3), q.z, r() * TAU, k, { seed: OLD[Math.floor(r() * 4)] }]); } yield;
  const T = [[], [], []], C = [[], []]; for (let i = 0; i < 1500 * Math.max(1, len / 110); i++) { const b = B0 - 8 + r() * (B1 - B0 + 20), d = off + 7 + 62 * r() ** 1.25, s = r() < 0.5 ? -d : d, q = L.bank(b, s); if (!open(q.x, q.z) || !far(q.x, q.z, d < 30 ? 2.6 : 1.5)) continue; const k = LIFE * (0.72 + 0.4 * r()), y = low(q.x, q.z, 0.9) - 0.1; if (d < 30 && !W.clear(q.x, q.z, { hw: 0.9 * k, H: 24 * k, y })) continue; put.push([q.x, q.z, 1.6]); if (d < 24) T[i % 3].push([q.x, y, q.z, r() * TAU, k]); else C[i % 2].push([q.x, y - 0.3, q.z, r() * TAU, k * 1.05]); if (i % 300 === 299) yield; }

  // ---- the floor: needles, brown and red, trodden bare on the path; moss wherever nobody walks, thickest about the old stems
  const MOSS = new THREE.Color(0x5e7a30), DEEP = new THREE.Color(0x36502a), NEEDLE = new THREE.Color(0x7a5638), EARTH = new THREE.Color(0x5e4a38), foot = (x, z) => { let s = 0; for (const p of GIANT) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < 9) s = Math.max(s, 1 - d / 9); } return s; };
  const tone = (x, z, c) => { const g = W.gap(x, z), n = wave(x, z, 0.15, 4), m = wave(x, z, 0.41, 9); return c.copy(DEEP).lerp(MOSS, smooth((n - 0.30) * 2.6)).lerp(NEEDLE, 0.80 * smooth((wave(x, z, 0.11, 8) + 0.35 * (m - 0.5) - 0.44) * 5) * (1 - 0.7 * smooth(foot(x, z) * 1.6))).lerp(EARTH, 0.85 * smooth((3.4 - g) / 2.2)); };
  for (const [step, hole] of [[1.5, (x, z) => side(x, z).d > 40], [5, (x, z) => side(x, z).d < 35]]) { sheet(W, { x0, z0, w: Math.ceil(S / 5) * 5, d: Math.ceil(S / 5) * 5, step, h: step < 2 ? H : (x, z) => H(x, z) - 0.3, hole, tone, mat: swardMat('', true), name: 'needles and moss' }); yield; }
  way(world, b0 - 1, b1 + 1, { kind: 'earth', glow: 0.2 });

  // ---- the trees
  for (const [x, y, z, ry, k, o] of GIANT) { const g = (o.girth ?? girth) * k * 1.35; W.add(oldCedar({ girth, colour: 0x24573f, ...o }), x, z, { y: y - 0.05, ry, s: k, solid: [g, g] }); yield; }
  T.forEach((l, k) => conifers(W, sugi({ ...YOUNG[k], colour: 0x2a6048 }), l)); C.forEach((l, k) => W.many(farConifer('sugi', k, 24, { bare: true, colour: 0x2f6650 }), l, { shadow: false })); yield;

  // ---- light between the stems, and dust in it
  const s0 = GROVE[0].sun, l = []; for (let b = B0; b < B1; b += 2.6) { const q = L.bank(b + r() * 1.4, -8 + r() * 15); l.push([q.x, q.z, 1.6 + r() * 2.6, 26]); } W.add(shafts(l, { colour: 0xfff0c0, op: 0.17, lean: [s0.x / s0.y, s0.z / s0.y] }), 0, 0); motes(W, { colour: 0xfff4c8, seed: 4, size: 0.05, n: 90, op: 0.7, drift: [0.10, 0.03, 0.06] });
  yield; return { L, H };
}
