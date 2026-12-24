// A hill with nothing on it but grass, and the sky. Three times in the chapter: the night of the comet, close behind her; the
// same night from far off, two small people on its edge; and the summer day it is remembered by.
//
//   yield* hill(W, b0, b1, { time: 'night' | 'day', crest: beat })     crest: the hill goes up ahead of that beat and has its edge there
import * as THREE from 'three';
import * as M from 'models/plants.js';
import { sheet, grass, ring, wave, rng, smooth, lerp, corners, midline, K, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { farTree, farFir, ranges } from 'places/far.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';

export function* hill(W, B0, B1, { time = 'night', crest = null, seed = 3 } = {}) {
  const night = time === 'night', r = rng(seed * 13), L = midline(B0, B1, { w: 4 }), m0 = L.mid((B0 + B1) / 2), D = [m0.dx, m0.dz], S = Math.max(240, (B1 - B0) * 7.2 + 170);
  const c0 = crest === null ? null : L.mid(crest), P = c0 && { x: c0.x + c0.dx * 27 - c0.dz * 19, z: c0.z + c0.dz * 27 + c0.dx * 19 };
  // level round the way, then over the edge and down on every side; the crest, if there is one, stands before the sky
  const H = (x, z) => { const q = L.loc(x, z), out = Math.max(0, q.d - 9), past = Math.max(0, (x - m0.x) * D[0] + (z - m0.z) * D[1] - (B1 - B0) * 3.6 - 12), n = wave(x, z, 0.06, seed), roll = 1.5 * (wave(x, z, 0.09, 2) - 0.45) * smooth((q.d - 5) / 12); let y = roll - 30 * smooth((out - 13) / 75) - 26 * smooth(past / 80) + 1.6 * n * smooth(out / 14);
    if (P) { const e = Math.hypot(x - P.x, z - P.z) / 22; y += 6.0 * Math.exp(-e * e) * smooth((q.d - 5) / 12); } return y; };
  const C = (night ? [0x33573f, 0x264a40, 0x4a7450, 0x1f3a3c] : [0x6faa3c, 0x3f8a4c, 0xa6c24e, 0x4c8a50]).map(c => new THREE.Color(c)), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.11, 4) - 0.5) * 4) * 0.8).lerp(C[2], smooth((wave(x, z, 0.09, 0.6) - 0.5) * 4)).lerp(C[3], smooth((L.off(x, z) - 40) / 60));
  sheet(W, { x0: m0.x - S / 2, z0: m0.z - S / 2, w: S, d: S, step: 2, h: H, tone, mat: swardMat(), name: 'the hill' }); yield;
  way(W, B0, B1 + 1, { kind: 'earth', ...(night ? { tint: 0x6f7c86, line: 0xc8d8ea, glow: 0.10 } : {}) });
  const src = [1, 2, 3].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 18 }).children[0]);
  grass(W, src, { x0: m0.x - S / 2, z0: m0.z - S / 2, w: S, d: S, tone, h: H, kinds: [[1.5, 0.7], [1.5, 1.7], [1.5, 2.4]], keep: (x, z) => { const q = L.loc(x, z); if (W.gap(x, z) < 1.8 || q.d > 25 || q.b < B0 - 3 || q.b > B1 + 4) return 0; return q.d < 4.4 ? 1 : 2 + (wave(x, z, 0.2, 9) > 0.55 ? 1 : 0); }, bright: night ? 1.9 : 2.2 }); yield;
  // drifts of small flowers, silver grass that catches the light
  { const beds = [], tall = []; for (let k = 0; k < (B1 - B0) * 1.1; k++) { const b = B0 + r() * (B1 - B0 + 2), s = (r() < 0.5 ? -1 : 1) * (4 + r() * 13), c = L.bank(b, s), n = 8 + Math.floor(r() * 11), w = 1.6 + r() * 2.4, reed = r() < 0.34; for (let i = 0; i < n; i++) { const a = i * 2.4, R = w * Math.sqrt(i / n), x = c.x + Math.cos(a) * R * 1.4, z = c.z + Math.sin(a) * R; if (W.gap(x, z) < 2.2 || !W.clear(x, z, { hw: 0.4, H: reed ? 1.6 : 0.8, y: H(x, z) })) continue; (reed ? tall : beds).push([x, H(x, z) - 0.05, z, a, (reed ? 0.7 : 1.1) + r() * 0.4]); } }
    W.many(M.makeFlowers({ kind: night ? 'daisy' : 'cosmos', seed: 3, count: 3, open: true }), beds, { shadow: false }); W.many(M.makeSilverGrass({ seed: 2 }), tall, { shadow: false }); } yield;
  // woods far below, and ranges behind them
  { const F = [[], [], []]; for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = S / 2 * (0.45 + 0.5 * r()), x = m0.x + Math.cos(a) * d, z = m0.z + Math.sin(a) * d; if (L.off(x, z) < 58 || (i & 1) && night || wave(x, z, 0.05, 5) < 0.42) continue; F[i % 3].push([x, H(x, z) - 0.6, z, r() * TAU, 0.8 + r() * 0.7]); } const h = night ? { hue: 0.44, sat: 0.24, light: 0.20 } : {}; [farTree(1, { ...h, tiny: true }), farTree(2, { ...h, tiny: true }), farFir(1, { ...h, tiny: true })].forEach((o, i) => W.many(o, F[i], { shadow: false })); }
  ranges(W, m0.x, m0.z, -34, B0 + 0.2, night ? [[300, 46, 0.62, 2], [350, 62, 0.44, 5]] : [[300, 50, 0.62, 2], [345, 70, 0.44, 5], [385, 88, 0.28, 9]], B1); yield;
  const air = motes(W, { colour: night ? 0x9adcff : 0xffffff, seed: 6, size: 0.1, op: 0.85, drift: [0.6, 0.14, -0.3], n: 150 });
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: night ? 0x8ac8ff : 0xfff2c0, power: night ? 0.7 : 0.4 }), p = q.ahead(2.4), bed = []; for (let j = 0; j < 3; j++) { const a = j * 2.4, R = 0.6 * Math.sqrt(j), x = q.ahead(2.8 + Math.sin(a) * R, Math.cos(a) * R * 1.4); if (W.gap(x.x, x.z) < 1.3) continue; const f = M.makeFlowers({ kind: 'daisy', seed: 1 + j % 7, count: 5, scale: 1.3 }); f.traverse(m => { m.castShadow = false; }); W.add(f, x.x, x.z, { y: H(x.x, x.z), ry: a }); bed.push(f); }
    W.onTap(q.beat, () => { o.go(); for (const f of bed) f.userData.react('tap', 1); air.burst(p.x, 0.5, p.z, 16); }); }
  yield; return { H, L, P };
}
