// The road round the lake, cut into the rock: on the left the bare face of it with trees leaning over, on the right a low rail
// and under it nothing but water, as wide as the picture; the comet stands over it and lies in it. Nobody here. This is where
// she falls: a bare road, so that one sees her and what she holds.
import { THREE, mesh, country, edge, railing, beside, hard, glow, STONE, rng, smooth, clamp, wave, PI, tarmac, DEW } from './vista.js';
import { corners } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { wires } from 'places/city.js';
import { makeUtilityPole, makeCornerMirror } from 'models/street.js';
import { crag } from 'places/crag.js';
import { makeBush } from 'models/plants.js';
import { lampPost } from 'models/shore.js';

export function* lakeside(W, b0, b1, { seed = 6, at = null, bay = null } = {}) {
  // (bay: [from, to], where the rock stands back and there is room beside the road)
  const wide = (b) => bay ? 13 * smooth((b - bay[0] + 3) / 3) * smooth((bay[1] + 3 - b) / 3) : 0;
  const LAKE = -7.5, prof = (r, b, n, m) => { if (r < 0) { const u = -r - wide(b); return u < 18.5 ? 0 : (8 + 3 * m) * smooth((u - 18.5) / 3) + 0.5 * Math.max(0, Math.min(u, 80) - 21) * (0.7 + 0.6 * n); } return r < 7.5 ? 0 : -9.5 * smooth((r - 7.5) / (6 + 7 * m)) - 5 * smooth((r - 20) / 20) + 46 * smooth((r - 165) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, at: at && { side: 1, ...at }, far: 200, step: 1.9, lawn: [5.5, 13], rim: [3.4, 3.4], close: 3,
    tone: (r, b, c, y) => { if (Math.abs(r) < 8) c.lerp(STONE, 0.5); if (y < LAKE + 1.6) c.lerp(STONE, 0.6); }, wood: [['broad', -21.5, -30, 120, 8], ['cedar', -24, -62, 300, 14], ['maple', -20.5, -24, 18, 6], ['cedar', 172, 245, 1000, 11, 0.9], ['cedar', 207, 251, 900, 7, 0.5]] }), { L, H, r } = C;
  rock(W, L, H, b0 - 6, b1 + 8, wide); way(W, b0 - 2.5, b1 + 6, { kind: 'asphalt', glow: 0.16 }); yield;
  // the road itself, grey and a little lighter than the land; after a shower: the sky and the comet lie in it
  yield* tarmac(W, b0 - 3, b1 + 6, { out: 3.4, colour: 0x7f8998, dew: DEW });
  railing(W, edge(b0 - 4, b1 + 7, 1, 3.7, 2.0));
  // on the lake's side of the rail the wooden lamps with their small roofs, one every twenty-odd metres; no light in them (never before the way, or before the camera)
  { let left = 0; for (const [x, z, t] of edge(b0 - 2, b1 + 6, 1, 4.55, 1.5)) { left -= 1.5; if (left > 0 || !W.clear(x, z, { hw: 0.9, H: 4.8 })) continue; const o = lampPost().clone(); W.add(o, x, z, { ry: t }); hard(W, o); left = 23; } } yield;
  { const run = []; for (let b = b0 + 1; b < b1 + 6; b += 6.5) { const q = L.bank(b, -9.4), at = W.group([[makeUtilityPole({ seed: 1 }), 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.9, reach: 2, maybe: true }); if (at) run.push([at.x, 8.2, at.z]); } const w = []; for (let i = 1; i < run.length; i++) for (const d of [0, 0.5]) w.push([[run[i - 1][0], run[i - 1][1] - d, run[i - 1][2]], [run[i][0], run[i][1] - d, run[i][2]]]); if (w.length) { const o = wires(w); W.add(o); } } yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 110, op: 0.6, drift: [0.1, 0.06, 0.1] });
  for (const q of corners(b0, b1)) { const p = q.ahead(2.6); W.onTap(q.beat, () => air.burst(p.x, 0.5, p.z, 10)); }
  yield; return C;
}
// the cut face of the hill: blocks broken off flat, in beds that all dip one way, ledges with grass on them, scree at the foot
function rock(W, L, H, b0, b1, wide) {
  crag(W, (b) => { const q = L.bank(b, -(15.9 + wide(b))); return { x: q.x, z: q.z, ry: q.ry }; }, b0, b1, { h: (b) => 8.8 + 3.2 * wave(b * 4.1, 0, 0.09, 2) + 0.9 * wave(b * 4.1, 5, 0.4, 7), lean: 0.2, block: 2.3, dip: 0.14, stone: 'grey', back: 5, green: 0.75, scree: 0.7, ground: H, seed: 23, name: 'the rock face' });
  // at its foot: bushes and long grass, in drifts
  const l = [], r = rng(23); for (let b = b0; b < b1; b += 0.22) { if (wave(b * 6, 2, 0.4, 3) < 0.5) continue; const q = L.bank(b, -(13.4 + wide(b) + 1.8 * r())), k = 0.5 + 0.7 * r(); if (W.gap(q.x, q.z) > 2.6 + k && W.clear(q.x, q.z, { hw: k, H: 1.7 * k })) l.push([q.x, H(q.x, q.z) - 0.08, q.z, r() * 6, k]); } W.many(makeBush({ seed: 3 }), l, { shadow: false });
}
