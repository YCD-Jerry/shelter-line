// Evening, no music: the head of the shrine's steps, under the gate, the round lake far below. Here the line stands still.
// It calls out over the water. The first ring runs from the line itself, then the water answers, ring after ring; the birds go up.
// Then it gets dark while it still stands there. Bright: the lake, the sun just over the hill behind it. Quiet: the dark wood on both sides.
import * as THREE from 'three';
import { mesh, tween, ease, held, once, Kit, craft, box, rod, PAINT as FLAT } from 'models/core.js';
import { makeTorii } from 'models/japan.js';
import { makeStoneLantern } from 'models/shrine.js';
import { makeHouse } from 'models/street.js';
import { water } from 'engine/skies.js';
import { sheet, ring, wave, rng, smooth, lerp, posAt, PI, TAU } from 'places/land.js';
import { CRAG } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { paintedTree } from 'places/woods.js';
import { farTree, farFir, ranges } from 'places/far.js';
import { birds } from 'places/city.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';

export const FROM = 183.5, CALL = 189.6;
const DEEP = -38, RL = 74;

export function* wish(W) {
  // S: where the line stands. u: metres on from there the way it goes, v: to the right of it
  const S = posAt(191), at = (u, v) => [S.x + u, S.z + v], r = rng(23), K = at(118, 74), lake = (x, z) => Math.hypot(x - K[0], z - K[1]) - RL - 4 * (wave(x, z, 0.08, 1) - 0.5), EDGE = 5.2;
  // the land: a level place among the trees, and from its edge the hill goes down to the water; round the water, hills
  const drop = (u, v) => smooth((Math.max(u - EDGE - 0.4 * Math.abs(wave(u, v, 0.2, 2) - 0.5) * 6 - (Math.abs(v) > 3.4 ? 1.6 * wave(u, v, 0.31, 5) : 0), (v - 8) * 0.9)) / 46);
  const H = (x, z) => { const u = x - S.x, v = z - S.z, d = lake(x, z), n = wave(x, z, 0.06, 3), m = wave(x, z, 0.022, 6), hill = 9 * smooth((-v - 14) / 34) * (1 - 0.6 * smooth(u / 50)) * (0.7 + 0.6 * n);
    let y = lerp(0, DEEP + 1.6 + 3 * n, drop(u, v)) + hill; const ring_ = smooth((d - 26) / 130) * smooth((Math.hypot(u, v) - 100) / 110); y = lerp(y, DEEP + 8 + 46 * (0.2 + m), ring_);
    if (d < 12) y = lerp(DEEP - 0.6, y, smooth((d + 1) / 13)); if (d < 0) y = DEEP - 0.6 - Math.min(5, -d * 0.4); return y; };
  const G1 = new THREE.Color(0x5f8a44), G2 = new THREE.Color(0x3f6f42), EARTH = new THREE.Color(0x8d7a60), SHORE = new THREE.Color(0x9a9a86);
  const tone = (x, z, c) => { const u = x - S.x, v = z - S.z, d = lake(x, z); c.copy(G2).lerp(G1, smooth((wave(x, z, 0.14, 4) - 0.3) * 2.4)); const e = Math.abs(v) - 3.6 - 1.4 * wave(x, z, 0.3, 1); if (u < EDGE && u > -60) c.lerp(EARTH, 0.8 * (1 - smooth(e / 1.6))); if (Math.abs(d) < 3) c.lerp(SHORE, 0.7); return c; };
  sheet(W, { x0: S.x - 60, z0: S.z - 62, w: 150, d: 150, step: 1.5, h: H, tone, mat: swardMat('', true), name: 'the hill' }); yield;
  sheet(W, { x0: S.x - 190, z0: S.z - 200, w: 620, d: 580, step: 6, h: (x, z) => H(x, z) - (x > S.x - 56 && x < S.x + 84 && z > S.z - 58 && z < S.z + 82 ? 1.8 : 0.1), tone, mat: swardMat(CRAG), name: 'hills' }); yield;
  way(W, FROM - 2.5, 191.2, { kind: 'stone' });
  const lakeO = water(RL * 2 + 60, RL * 2 + 60, { deep: 0x2a3f86, clear: 0.16, ripple: 0.02, name: 'round lake' }); W.add(lakeO, K[0], K[1], { y: DEEP }); ranges(W, S.x + 40, S.z + 40, -14, FROM, undefined, 194.4); yield;

  // ---- the gate at the head of the steps, a lantern on each side of it, the steps going down out of sight, their red rails
  const g = makeTorii({ seed: 2, width: 6.4, height: 6.4 }); W.add(g, ...at(3.6, 0), { ry: PI / 2, solid: true });
  for (const s of [-1, 1]) W.add(makeStoneLantern({ light: true }), ...at(1.4, s * 5.4), { ry: PI / 2, solid: true }).scale.setScalar(1.3);
  { const k = new Kit(8); for (let i = 0; i < 60; i++) k.add(box(0.8, 0.36, 5.2, 0.03), i % 2 ? 0xbab4a8 : 0xaaa498, FLAT, EDGE + 0.2 + i * 0.72, -0.16 - i * 0.36, 0); const R = [[EDGE - 1, 0], [EDGE - 1, 1.35], [EDGE + 0.4, 1.35], [EDGE + 43, -20.2]]; for (const s of [-1, 1]) R.slice(1).forEach(([u, y], n) => rod(k, [R[n][0], R[n][1], s * 2.9], [u, y, s * 2.9], 0.09, 0xd8402c)); const o = craft(k.geo(0.1)); o.name = 'the steps'; W.add(o, S.x, S.z); } yield;

  // ---- the wood: tall and dark behind and beside her, open in front; on the far hills only its heads
  const near = [paintedTree('cedar', 1, 13), paintedTree('cedar', 2, 14), paintedTree('broad', 1, 9)], T = [[], [], []];
  for (let i = 0; i < 900; i++) { const u = -58 + r() * 116, v = -56 + r() * 118, [x, z] = at(u, v), y = H(x, z), k = 0.85 + r() * 0.5; if (Math.abs(v) < 7.4 && u < 14 || wave(x, z, 0.1, 5) < 0.3 || u > 6 && r() < 0.35) continue; if (T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 3.4)) || !W.clear(x, z, { hw: 2.6, H: 12 * k, y })) continue; const a = Math.atan2(v + 14, u + 12); if (u > -7 && a > -0.3 && a < 1.3 && y > -36) continue; T[i % 5 === 4 ? 2 : i % 2].push([x, y - 0.4, z, r() * TAU, k]); }
  near.forEach((o, i) => W.many(o, T[i])); yield;
  const F = [[], [], [], []]; for (let i = 0; i < 5600; i++) { const x = S.x - 180 + r() * 590, z = S.z - 190 + r() * 560, d = lake(x, z), y = H(x, z); if (d < 10 || Math.abs(x - S.x - 10) < 66 && Math.abs(z - S.z) < 62 || wave(x, z, 0.03, 5) < 0.3 || d < 36 && r() < 0.8) continue; F[Math.floor(r() * 4)].push([x, y - 0.4, z, r() * TAU, 0.9 + r() * 0.6]); if (i % 900 === 899) yield; }
  [farTree(1, { tiny: true }), farTree(2, { tiny: true }), farFir(1, { tiny: true }), farFir(2, { tiny: true })].forEach((o, i) => W.many(o, F[i], { shadow: false })); yield;

  // ---- her town down by the water: somebody is at home in every other house
  const homes = []; for (let i = 0; i < 74; i++) { const a = PI + 0.55 + (r() - 0.5) * 3.4, R = RL + 13 + r() * 30, x = K[0] + Math.cos(a) * R, z = K[1] + Math.sin(a) * R; if (Math.hypot(x - S.x, z - S.z) < 62 || homes.some(h => Math.hypot(h[0] - x, h[1] - z) < 8.6)) continue; homes.push([x, z]); const o = makeHouse({ seed: 1 + i % 7, style: i % 6, floors: 1 + (i % 3 === 0), light: i % 3 !== 1 }); o.traverse(m => { m.castShadow = false; }); W.add(o, x, z, { y: H(x, z) - 0.2, ry: Math.atan2(K[0] - x, K[1] - z) + (r() - 0.5) * 0.3 }); if (i % 20 === 19) yield; } yield;

  // ---- the call. From her over the stones; a breath later the water, from this shore outward, three times
  const one = ring(W, S.x, S.z, { R: 13, colour: 0xffe0b8, power: 1.1, secs: 1.5, y: 0.09 }), air = motes(W, { colour: 0xffc890, seed: 6, size: 0.1, n: 120, op: 0.7, drift: [0.5, 0.1, 0.3] }), A = held({ k: 0 });
  W.at(CALL, () => { one.go(); air.burst(S.x + 1, 0.8, S.z, 40); tween(2.2, t => { A.k = Math.sin(PI * t); }); });
  const near_ = [K[0] - 26, K[1] - 18]; [1.0, 2.0, 3.0].forEach((d, i) => { const o = ring(W, ...near_, { y: DEEP + 0.12, R: 66 - i * 6, colour: 0xffe6cc, power: 1.0 - 0.2 * i, secs: 3.4, name: 'ring on the lake' }); W.at(CALL + d, () => o.go()); });
  for (const [u, v, d] of [[9, -8, 0.15], [16, 13, 0.35]]) { const b = birds(W, ...at(u, v), { n: 9, colour: 0x2c3050, seed: 3 + v, y: H(...at(u, v)) + 0.4 }); W.at(CALL + d, () => b.fly()); }
  yield;
}
