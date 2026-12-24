// Down from the shrine on the mountain, by night: flagstones, a row of stone lanterns on either side, high red gates over the way.
// On the left the wood comes down to a mossy wall; on the right the land drops away, and there lies all she has to save: the town with
// its lights on, the lake, the comet over it and in it.
import { THREE, country, roofs, beside, hard, STONE, EARTH, MOSS, glow, smooth, wave, PI, TAU } from './vista.js';
import { corners, ring } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { makeTorii } from 'models/japan.js';
import { makeStoneLantern } from 'models/shrine.js';
import { tween, Kit, craft, box, PAINT } from 'models/core.js';

export function* steps(W, b0, b1, { seed = 4 } = {}) {
  const LAKE = -21, prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 9.5 ? 0 : 1.7 * smooth((u - 9.5) / 0.7) + 0.42 * Math.max(0, Math.min(u, 70) - 13) * (0.8 + 0.5 * n); } return r < 9 ? 0 : -0.35 * (r - 9) * (0.7 + 0.6 * n) - 14.5 * smooth((r - 13) / 18) + (r > 40 ? 1.6 * (n - 0.5) : 0) - 9 * smooth((r - 72 - 16 * m) / 9) + 34 * smooth((r - 175) / 60) * (0.4 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, far: 190, lawn: [6.5, 19],
    tone: (r, b, c, y, x, z) => { if (r < -8.8 && r > -11.5) c.lerp(STONE, 0.55); if (Math.abs(r) < 9) c.lerp(EARTH, 0.35 * smooth((9 - Math.abs(r)) / 3)); },
    wood: [['cedar', -13, -62, 420, 17], ['cedar', -15, -40, 90, 24], ['maple', -10.5, -14, 22, 8], ['maple', 11, 15, 7, 6], ['cedar', 20, 32, 14, 10], ['broad', 74, 84, 60, 7], ['cedar', 183, 250, 900, 11, 0.9], ['cedar', 218, 256, 900, 7, 0.5]] }), { L, H, r } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'stone', glow: 0.14 }); yield;
  // the town on the shore, all of its windows lit: it is a holiday
  { const T = []; for (let i = 0; i < 900 && T.length < 170; i++) { const q = L.bank(b0 - 14 + r() * (b1 - b0 + 34), 33 + 42 * r()), y = H(q.x, q.z); if (y < LAKE + 0.8 || T.some(t => Math.hypot(t[0] - q.x, t[2] - q.z) < 8.5)) continue; T.push([q.x, y - 0.3, q.z, q.ry + (r() < 0.5 ? 0 : PI / 2) + 0.2 * (r() - 0.5), 0.9 + 0.2 * r()]); } roofs(W, T, { glow: 1.25 }); } yield;
  // the lanterns: pairs along the edge of the stones, burning; every second one lights the ground
  { const l = [], w = []; for (let b = b0 - 2, i = 0; b < b1 + 5; b += 1.15, i++) for (const s of [-1, 1]) { const q = beside(W, L, b, s, 5.4, 2.9, 10); if (!q || !W.clear(q.x, q.z, { hw: 0.5, H: 2.6 })) continue; (i % 2 ? l : w).push([q.x, H(q.x, q.z) - 0.03, q.z, q.ry + PI / 2, 1.12]); if (i % 2 === (s > 0 ? 1 : 0)) W.lamp(q.x, q.z, { colour: 0xffa858, reach: 6.5, k: 0.9, on: true }); }
    [l, w].forEach((p, k) => { for (const m of hard(W, W.many(makeStoneLantern({ light: true, seed: k + 1 }), p))) m.userData.hard = { name: 'stone lantern' }; }); } yield;
  // the gates: only where the way stays near the middle, so that both posts stand well off it
  { let last = b0 - 1; const w = 8.4; for (let b = b0 + 4; b < b1 - 1; b += 0.2) { if (b - last < 9) continue; const f = [-1, 1].map(s => L.bank(b, s * w)); if (f.some(q => W.gap(q.x, q.z) < 2.3 || !W.clear(q.x, q.z, { hw: 0.7, H: 12 }))) continue; last = b; const m = L.mid(b), t = makeTorii({ seed: 1, width: 7.2, height: 6.0 }); t.scale.setScalar(w * 2 / 7.2); t.userData.hangs = 'on its two posts'; W.add(t, m.x, m.z, { ry: Math.atan2(m.dx, m.dz), y: -0.05 }); hard(W, t); } }
  const air = motes(W, { colour: 0xffc890, seed: 6, size: 0.1, n: 130, op: 0.7, drift: [0.15, 0.1, 0.05] });
  for (const q of corners(b0, b1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xffc890, power: 0.5 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 12); }); }
  yield; return C;
}
