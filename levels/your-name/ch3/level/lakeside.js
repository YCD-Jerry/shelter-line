// The road round the lake, cut into the rock: on the left the bare face of it with trees leaning over, on the right a low rail
// and under it nothing but water, as wide as the picture; the comet stands over it and lies in it. Nobody here. This is where
// she falls: a bare road, so that one sees her and what she holds.
import { THREE, country, edge, railing, STONE, rng, smooth, clamp, wave, PI } from './vista.js';
import { corners, ring } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { wires } from 'places/city.js';
import { makeUtilityPole, makeCornerMirror } from 'models/street.js';
import { asRock } from 'models/rocks.js';
import { makeBush } from 'models/plants.js';

export function* lakeside(W, b0, b1, { seed = 6 } = {}) {
  const LAKE = -7.5, prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 18.5 ? 0 : (8 + 3 * m) * smooth((u - 18.5) / 3) + 0.5 * Math.max(0, Math.min(u, 80) - 21) * (0.7 + 0.6 * n); } return r < 7.5 ? 0 : -9.5 * smooth((r - 7.5) / (6 + 7 * m)) - 5 * smooth((r - 20) / 20) + 46 * smooth((r - 165) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, far: 200, step: 1.9, lawn: [5.5, 13], close: 3,
    tone: (r, b, c, y) => { if (Math.abs(r) < 8) c.lerp(STONE, 0.5); if (y < LAKE + 1.6) c.lerp(STONE, 0.6); }, wood: [['broad', -21.5, -30, 120, 8], ['cedar', -24, -62, 300, 14], ['maple', -20.5, -24, 18, 6], ['cedar', 172, 245, 1000, 11, 0.9], ['cedar', 207, 251, 900, 7, 0.5]] }), { L, H, r } = C;
  rock(W, L, H, b0 - 6, b1 + 8); way(W, b0 - 2.5, b1 + 6, { kind: 'asphalt', glow: 0.16 }); yield;
  // the road itself, grey and a little lighter than the land
  yield* tarmac(W, b0 - 3, b1 + 6);
  railing(W, edge(b0 - 4, b1 + 7, 1, 1.7, 2.0)); yield;
  { const run = []; for (let b = b0 + 1; b < b1 + 6; b += 6.5) { const q = L.bank(b, -9.4), at = W.group([[makeUtilityPole({ seed: 1 }), 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.9, reach: 2, maybe: true }); if (at) run.push([at.x, 8.2, at.z]); } const w = []; for (let i = 1; i < run.length; i++) for (const d of [0, 0.5]) w.push([[run[i - 1][0], run[i - 1][1] - d, run[i - 1][2]], [run[i][0], run[i][1] - d, run[i][2]]]); if (w.length) { const o = wires(w); W.add(o); } } yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 110, op: 0.6, drift: [0.1, 0.06, 0.1] });
  for (const q of corners(b0, b1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xa8d0ff, power: 0.45 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 10); }); }
  yield; return C;
}
// the cut face of the hill: beds of rock lying over each other, hard ones standing out as ledges with grass on them, gullies down it
function rock(W, L, H, b0, b1) {
  const P = [], C = [], I = [], c = new THREE.Color(), GREY = new THREE.Color(0x6f747c), DARK = new THREE.Color(0x3f464e), WARM = new THREE.Color(0x8a8078), GREEN = new THREE.Color(0x4a6a44), row = 30, st = 0.11, n = Math.ceil((b1 - b0) / st), beds = Array.from({ length: 16 }, (_, i) => [0.35 * wave(i * 3.1, 7, 1.3, 2), wave(i * 5.7, 3, 0.9, 5)]);
  for (let i = 0; i <= n; i++) { const b = b0 + i * st, s = b * 4.1, top = 8.5 + 3.5 * wave(s, 0, 0.09, 2) + 1.2 * wave(s, 5, 0.4, 7), rib = 1.5 * Math.abs(wave(s, 1, 0.33, 4) - 0.5) * 2 + 0.8 * Math.abs(wave(s, 9, 0.9, 1) - 0.5) * 2;
    for (let j = 0; j <= row; j++) { const t = j / row, y = -0.4 + t * (top + 0.4), lay = y * 0.95 + 0.9 * (wave(s, 3, 0.06, 1) - 0.5) * 3 + 0.18 * Math.sin(s * 1.7), k = Math.floor(lay), f = lay - k, B = beds[((k % 16) + 16) % 16], ledge = B[1] > 0.5 ? 0.55 * smooth(f / 0.12) * (1 - 0.6 * smooth((f - 0.75) / 0.25)) : 0.1, crack = 0.35 * smooth((Math.abs(wave(s + k * 13, k, 0.55, 3) - 0.5) * 2 - 0.86) * 9);
      const u = 15.6 + 2.6 * t * t + 1.4 * t - ledge + rib * (0.4 + 0.6 * t) + crack - B[0], q = L.bank(b, -u); P.push(q.x, y, q.z);
      c.copy(DARK).lerp(GREY, 0.35 + 0.65 * wave(s * 1.3, y * 3, 0.8, 4)).lerp(WARM, 0.55 * B[1] * wave(s, k * 4, 0.2, 9)); c.lerp(GREEN, clamp(smooth((f - 0.72) / 0.2) * (B[1] > 0.5 ? 0.9 : 0.2) * smooth((wave(s, k * 9, 0.35, 6) - 0.35) * 5) + smooth((t - 0.93) / 0.05) + 0.7 * smooth((0.08 - t) / 0.08))); c.multiplyScalar(0.8 + 0.35 * ledge - 0.4 * crack); C.push(c.r, c.g, c.b); }
    if (i) for (let j = 0; j < row; j++) { const a = (i - 1) * (row + 1) + j, d = i * (row + 1) + j; I.push(a, d, a + 1, a + 1, d, d + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = asRock(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'the rock face'; W.add(o);
  // at its foot: bushes and long grass, in drifts
  const l = [], r = rng(23); for (let b = b0; b < b1; b += 0.22) { if (wave(b * 6, 2, 0.4, 3) < 0.5) continue; const q = L.bank(b, -(13.4 + 1.8 * r())), k = 0.5 + 0.7 * r(); if (W.gap(q.x, q.z) > 2.6 + k && W.clear(q.x, q.z, { hw: k, H: 1.7 * k })) l.push([q.x, H(q.x, q.z) - 0.08, q.z, r() * 6, k]); } W.many(makeBush({ seed: 3 }), l, { shadow: false });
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
