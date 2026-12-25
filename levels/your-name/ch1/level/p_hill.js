// A hill with nothing on it but grass, and the sky. Three times in the chapter: the night of the comet, close behind her; the
// same night from far off, two small people on its edge; and the summer day it is remembered by.
//
//   yield* hill(W, b0, b1, { time: 'night' | 'day', crest: beat, broad })     crest: the hill goes up ahead of that beat and has its edge there
//   broad: no round top but a wide down that rolls on to both sides, for a camera that comes in from high above it
import * as THREE from 'three';
import { posy, clearing } from 'models/meadow.js';
import { sheet, grass, wave, rng, smooth, lerp, corners, midline, K, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { swardMat } from 'places/sward.js';
import { farTree, farFir } from 'places/far.js';
import { paintedTree } from 'places/woods.js';
import { horizon } from 'places/horizon.js';
import { way } from 'places/way.js';

export function* hill(W, B0, B1, { time = 'night', crest = null, seed = 3, broad = false } = {}) {
  const night = time === 'night', r = rng(seed * 13), L = midline(B0, B1, { w: 4 }), m0 = L.mid((B0 + B1) / 2), D = [m0.dx, m0.dz], S = broad ? 336 : Math.max(240, (B1 - B0) * 7.2 + 170);
  const c0 = crest === null ? null : L.mid(crest), P = c0 && { x: c0.x + c0.dx * 27 - c0.dz * 19, z: c0.z + c0.dz * 27 + c0.dx * 19 };
  // level round the way, then over the edge and down on every side; the crest, if there is one, stands before the sky
  const down = (x, z) => { const { r, d } = L.loc(x, z), on = (x - m0.x) * D[0] + (z - m0.z) * D[1], k = smooth((d - 6) / 26); return 1.5 * (wave(x, z, 0.09, 2) - 0.45) * smooth((d - 5) / 12) + 9 * (wave(x, z, 0.036, seed) - 0.45) * k + 5 * Math.exp(-(((r - 36) / 17) ** 2) - ((on + 6) / 34) ** 2) - 38 * smooth((-r - 32) / 100) - 36 * smooth((r - 58) / 100) - 34 * smooth((on - (B1 - B0) * 3.6 - 15) / 100); };
  const H = broad ? down : (x, z) => { const q = L.loc(x, z), out = Math.max(0, q.d - 9), past = Math.max(0, (x - m0.x) * D[0] + (z - m0.z) * D[1] - (B1 - B0) * 3.6 - 12), n = wave(x, z, 0.06, seed), roll = 1.5 * (wave(x, z, 0.09, 2) - 0.45) * smooth((q.d - 5) / 12); let y = roll - 30 * smooth((out - 13) / 75) - 26 * smooth(past / 80) + 1.6 * n * smooth(out / 14);
    if (P) { const e = Math.hypot(x - P.x, z - P.z) / 22; y += 6.0 * Math.exp(-e * e) * smooth((q.d - 5) / 12); } return y; };
  const C = (night ? [0x33573f, 0x264a40, 0x4a7450, 0x1f3a3c] : [0x6faa3c, 0x3f8a4c, 0xa6c24e, 0x4c8a50]).map(c => new THREE.Color(c)), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.11, 4) - 0.5) * 4) * 0.8).lerp(C[2], smooth((wave(x, z, 0.09, 0.6) - 0.5) * 4)).lerp(C[3], smooth((L.off(x, z) - 40) / 60));
  sheet(W, { x0: m0.x - S / 2, z0: m0.z - S / 2, w: S, d: S, step: 2, h: H, tone, mat: swardMat(), name: 'the hill' }); yield;
  way(W, B0 - 3, B1 + 1, { kind: 'earth', ...(night ? { tint: 0x6f7c86, line: 0xc8d8ea, glow: 0.10 } : {}) });
  grass(W, { x0: m0.x - S / 2, z0: m0.z - S / 2, w: S, d: S, tone, h: H, kinds: ['turf', 'low', 'tall'], season: night ? 'autumn' : 'summer', ...(broad ? { reach: 96, flowers: { himejoon: 0.44, nadeshiko: 0.24, clover: 0.22 } } : (P || !night) && { reach: 80 }), keep: (x, z) => { const q = L.loc(x, z), top = P && Math.hypot(x - P.x, z - P.z) < 30 && x - P.x + z - P.z < 7; if (W.gap(x, z) < 1.1 || !top && (q.d > (broad ? 36 : night ? 25 : 34) || q.b < B0 - (broad ? 6 : 3) || q.b > B1 + 4)) return 0; if (top) { const a = (x - P.x + z - P.z) * Math.SQRT1_2, c = (z - P.z - x + P.x) * Math.SQRT1_2 - 0.8 - 0.45 * a, e = 2 * wave(x, z, 0.35, 4); if (a > -26 + 2 * e && Math.abs(c) < 5.6 + e) return 1.5; } const n = q.d < 3.4 + 2.4 * wave(x, z, 0.5, 3) ? 1 : 2 + (wave(x, z, 0.2, 9) > 0.55 ? 1 : 0); return broad && q.d < 8 && !W.clear(x, z, { hw: 2.1, H: 2, y: H(x, z) }) ? n + 0.5 : n; } }); yield;        // (a half: grass, but no flowers; on the crest it is short where the two stand, one sees them from head to foot)
  // woods far below, and ranges behind them
  if (broad) { const T = [[], [], [], []], ahead = (x, z) => { const { r } = L.loc(x, z), on = (x - m0.x) * D[0] + (z - m0.z) * D[1]; return on > -20 && r > -46 && r < 40; }; for (let i = 0; i < 2600; i++) { const x = m0.x + (r() - 0.5) * (S - 16), z = m0.z + (r() - 0.5) * (S - 16), y = H(x, z), k = 0.75 + 0.5 * r(); if (L.off(x, z) < 40 || wave(x, z, 0.055, 5) < 0.50 || ahead(x, z) && y + 11 * k > -3 || T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 4.4)) || !W.clear(x, z, { hw: 4, H: 10 * k, y })) continue; T[i % 7 === 0 ? 3 : i % 3].push([x, y - 0.4, z, r() * TAU, k]); }
    [paintedTree('broad', 1, 10), paintedTree('broad', 2, 9), paintedTree('broad', 4, 11), paintedTree('cedar', 1, 13)].forEach((o, i) => W.many(o, T[i], { shadow: false })); }
  else { const F = [[], [], []]; for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = S / 2 * (0.45 + 0.5 * r()), x = m0.x + Math.cos(a) * d, z = m0.z + Math.sin(a) * d; if (L.off(x, z) < 58 || (i & 1) && night || wave(x, z, 0.05, 5) < 0.42) continue; F[i % 3].push([x, H(x, z) - 0.6, z, r() * TAU, 0.8 + r() * 0.7]); } const h = night ? { hue: 0.44, sat: 0.24, light: 0.20 } : {}; [farTree(1, { ...h, tiny: true }), farTree(2, { ...h, tiny: true }), farFir(1, { ...h, tiny: true })].forEach((o, i) => W.many(o, F[i], { shadow: false })); }
  horizon(W, m0.x, m0.z, 4, B0 + 0.2, B1, { round: true, haze: night ? 1.25 : 1 }); yield;
  const lit = stretch(W, B0, B1, { colour: night ? 0xc4e6ff : 0xfffae0, power: 0.75, half: 0.55 });
  // on every corner a handful of flowers comes up out of the grass
  const all = []; corners(B0, B1).forEach((q, i) => { const kinds = night ? ['nokongiku', 'cosmos', 'waremoko'] : ['himejoon', 'nadeshiko', 'cosmos'], up = []; for (let j = 0; j < 2; j++) { const p = q.ahead(3.0 + 0.6 * j, (j - 0.5) * 2.2), f = kinds[(i + j) % 3]; if (W.gap(p.x, p.z) < 1.5 || !W.clear(p.x, p.z, { hw: 0.8, H: 1.7, y: H(p.x, p.z) })) continue; const o = posy(f, { seed: 1 + (i + j) % 4, closed: 0.45, light: night ? 0.8 : 1.4 }); W.add(o, p.x, p.z, { y: H(p.x, p.z) - 0.04, ry: i }); up.push(o); all.push(o); }
    W.onTap(q.beat, () => { lit.go(q); for (const o of up) o.userData.react(); }); }); W.late.push(() => clearing(W, all));
  yield; return { H, L, P };
}
