// What grows between a country road and the wall that holds the hill up behind it, as the road menders of a Japanese valley leave it: short turf along the asphalt, in autumn knee-high grass
// behind it, silver grass where their machine doesn't reach, shrubs in heaps at the wall's foot; and over the wall's top come kudzu and ivy and hang down it in tongues.
//
//   yield* verge(W, { L, H, b0, b1, side, from: 4.2, bank: 10, wall: { at: 14.6, lean: 0.32, top: (b) => 7.4 }, seed })
//     L, H     the middle of the way (midline) and the height of the ground          side   on which side of the way the wall stands: 1 right, -1 left
//     from     metres from the edge of the way (engine/road.js) to where the paving ends          bank   how far the green goes on the other side, in metres from the middle (0: not at all)
//     wall     at: metres from the middle of the way to its foot, lean: how far it leans back with every metre, top(b): how high it is; without a wall there are neither shrubs nor creepers
//     tone     (x, z, c) => the ground's own colour there          silver   how much silver grass: 0 .. 1
import * as THREE from 'three';
import { broad, broads, creeper } from '../models/broad.js';
import { offRoad } from '../engine/road.js';
import { grass, rng, smooth, clamp, lerp, wave, TAU } from './land.js';

const DARK = new THREE.Color(0x2f4c3e), MOSS = new THREE.Color(0x4c6b44), M = 5.82;      // (metres of the middle line to a beat)

export function* verge(W, { L, H, b0, b1, side = 1, from = 4.2, bank = 0, wall = null, silver = 0.5, seed = 3, reach = 90, tone = (x, z, c) => c.copy(DARK).lerp(MOSS, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)), flowers = { nokongiku: 0.16, himejoon: 0.14 } }) {
  const r = rng(seed * 57 + 9), foot = wall ? wall.at : 1e9, bed = [], S = [[], []];
  if (wall) {
    // ---- shrubs at its foot, in heaps, with room between one heap and the next
    for (let i = 0; i < 1400 && bed.length < (b1 - b0) * 2.4; i++) { const b = lerp(b0, b1, r()); if (wave(b * M, 7, 0.07, seed) < 0.5) continue; const k = 0.9 + 1.0 * r() ** 2, q = L.bank(b, side * (foot - 0.98 * k - 2.0 * r() ** 2.2)); if (offRoad(q.x, q.z) < from + 1.1 * k || bed.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < (p[2] + k) * 0.6)) continue; const y = H(q.x, q.z); if (!W.clear(q.x, q.z, { hw: k, H: 1.2 * k, y }) || (W.taken || []).some(t => t.place === W.cur && Math.hypot(t.x - q.x, t.z - q.z) < k + 0.5)) continue;
      bed.push([q.x, q.z, k]); S[i % 2].push([q.x, y - 0.08, q.z, r() * TAU, k]); if (i % 200 === 199) yield; }
    S.forEach((l, j) => { if (l.length) broads(W, broad({ kind: 'bush', seed: seed + j, coarse: true, limbs: false, clump: 0.36, leaf: 0.78, clouds: 7, hue: 0.18 + 0.12 * j, own: 0.18 }), l, { shadow: false, hard: false }); }); yield;
    // ---- over its top: every plant has its own stretch of wall, and its shoots hang as far as they have come
    for (let a = b0, k = 0; a < b1; a += 6, k++) { const e = Math.min(b1, a + 6), mid = L.bank((a + e) / 2, side * foot), list = [];
      for (let m = a * M; m < e * M; m += 0.78) { const b = m / M, top = wall.top(b), big = smooth((wave(m, 0, 0.062, seed + 3) - 0.30) * 2.8), down = 0.3 + top * 0.95 * big * smooth((wave(m, 1, 0.55, seed + 5) - 0.16) * 1.5) * (0.62 + 0.38 * r());
        for (let d = -0.2; d < down; d += 0.62) { const t = clamp(d / down), y = top - d + 0.24 * (r() - 0.5), thick = smooth((wave(m, d * 1.5, 0.62, 9) - 0.34) * 2.4) * (1 - 0.7 * t), q = L.bank(b + (r() - 0.5) * 0.10, side * (foot + wall.lean * y - 0.04 - 0.70 * thick)), o = L.bank(b, side * (foot - 1)), n = Math.hypot(o.x - q.x, o.z - q.z) || 1;      // (it lies in cushions: what stands out catches the light, what lies between them is dark)
          list.push([q.x - mid.x, y, q.z - mid.z, (o.x - q.x) / n, (o.z - q.z) / n, lerp(0.50, 0.74, thick) * lerp(1.08, 0.66, t * t) * (0.86 + 0.28 * r()), lerp(-0.34, 0.12, thick)]); } }
      if (list.length) { const o = creeper(list, { seed: seed + k, hue: 0.21, near: 0 }); o.castShadow = false; W.add(o, mid.x, mid.z); } yield; }
  }
  // ---- the green itself
  let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; const far = Math.max(bank, wall ? foot : 14); for (let b = b0; b <= b1; b += 1) for (const s of [-1, 1]) { const q = L.bank(b, s * far); X0 = Math.min(X0, q.x); X1 = Math.max(X1, q.x); Z0 = Math.min(Z0, q.z); Z1 = Math.max(Z1, q.z); }
  grass(W, { x0: X0, z0: Z0, w: X1 - X0, d: Z1 - Z0, S: 1.45, reach, season: 'autumn', tone, h: H, flowers, bright: 1.15, name: 'the verge', keep: (x, z) => { const e = offRoad(x, z) - from; if (e < 0.25 || e > far) return 0; const q = L.loc(x, z), u = q.r * side; if (q.b < b0 || q.b > b1 || u > foot - 0.25 || u < -bank) return 0;
    const n = wave(x, z, 0.16, seed) + 0.5 * (wave(x, z, 0.5, seed + 1) - 0.5), back = wall && u > 0 ? smooth((u - foot + 4.6) / 3) : 0; return e < 0.9 ? 1 : n + 0.34 * back > 1.02 - 0.62 * silver ? 3 : n < 0.36 - 0.3 * back ? 1 : 2; } }); yield;
}
