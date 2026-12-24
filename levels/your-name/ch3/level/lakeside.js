// The road round the lake, cut into the rock: on the left the bare face of it with trees leaning over, on the right a low rail
// and under it nothing but water, as wide as the picture; the comet stands over it and lies in it. Nobody here. This is where
// she falls: a bare road, so that one sees her and what she holds.
import { THREE, country, edge, railing, STONE, EARTH, smooth, clamp, wave, PI } from './vista.js';
import { corners, ring } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { wires } from 'places/city.js';
import { makeUtilityPole, makeCornerMirror } from 'models/street.js';
import { paintedTree } from 'places/woods.js';

export function* lakeside(W, b0, b1, { seed = 6 } = {}) {
  const LAKE = -7.5, prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 14 ? 0 : (6.5 + 4 * m) * smooth((u - 14 - 1.6 * n) / 2.6) + 0.5 * Math.max(0, Math.min(u, 80) - 18) * (0.7 + 0.6 * n); } return r < 7.5 ? 0 : -9.5 * smooth((r - 7.5) / (6 + 7 * m)) - 5 * smooth((r - 20) / 20) + 46 * smooth((r - 165) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, far: 200, step: 1.9, lawn: [5.5, 13], close: 3,
    tone: (r, b, c, y) => { if (Math.abs(r) < 8) c.lerp(STONE, 0.5); if (y < LAKE + 1.6) c.lerp(STONE, 0.6); }, wood: [['broad', -18.5, -30, 120, 8], ['cedar', -21, -62, 300, 14], ['maple', -17.5, -21, 18, 6], ['cedar', 176, 250, 330, 13, 1.6], ['broad', 172, 240, 260, 9, 1.5]] }), { L, H, r } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'asphalt', glow: 0.16 }); yield;
  // the road itself, grey and a little lighter than the land
  yield* tarmac(W, b0 - 3, b1 + 6);
  railing(W, edge(b0 - 4, b1 + 7, 1, 1.05, 2.0)); yield;
  { const run = []; for (let b = b0 + 1; b < b1 + 6; b += 6.5) { const q = L.bank(b, -9.4), at = W.group([[makeUtilityPole({ seed: 1 }), 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.9, reach: 2, maybe: true }); if (at) run.push([at.x, 8.2, at.z]); } const w = []; for (let i = 1; i < run.length; i++) for (const d of [0, 0.5]) w.push([[run[i - 1][0], run[i - 1][1] - d, run[i - 1][2]], [run[i][0], run[i][1] - d, run[i][2]]]); if (w.length) { const o = wires(w); W.add(o); } } yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 110, op: 0.6, drift: [0.1, 0.06, 0.1] });
  for (const q of corners(b0, b1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xa8d0ff, power: 0.45 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 10); }); }
  yield; return C;
}
// a country road under the way: smooth edges, worn, grass eating into it
import { sections, toXZ } from 'engine/road.js';
import { groundMat } from 'engine/ground.js';
import { ASPHALT } from 'places/city.js';
import { mesh } from 'models/core.js';
export function* tarmac(W, b0, b1, { out = 0.35, colour = 0x59606c, y = 0.012, name = 'the road', paint = ASPHALT } = {}) {
  const S = sections(b0, b1), P = [], I = [], N = []; S.forEach((q, i) => { const e = 0.35 * (wave(q.u, 0, 0.5, 3) - 0.5); for (const v of [q.lo - out - e, q.hi + out + e]) { const [x, z] = toXZ(q.u, v); P.push(x, 0, z); N.push(0, 1, 0); } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = groundMat(paint, { colour, name: 'tarmac' }); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -1; const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o, 0, 0, { y }); yield; return o;
}
