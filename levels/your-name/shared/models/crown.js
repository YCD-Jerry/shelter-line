// Foliage as a background painter lays it on: masses, light above and dark beneath, with heaps of small leaves over them like
// shingles and twig ends that break the outline. For a great tree, a bush, green hanging over a wall.
//
//   crown(pads, { tone, mid, span, leaf, seed, light }) -> { geo, shade }     geo wants leafMat(colours, 'fine')
//       pads   [[x, y, z, R] ...] the masses; more of them close together make one body, gaps between them make it leafy
//       tone   (x, y, z, R) -> (v) -> how light the place v of that mass is, 1 as it comes (deep in the crown less)
//       mid    (x, y, z, R) -> [x, y, z] the middle the crown turns round there; span: [rx, ry, rz] how large it is
//       leaf   1 for a tree of twenty metres, 0.4 for a bush beside the way     light: a third of it, for far off or for a double
//   thrift(mesh, shade): its shadow drawn from the masses alone, large and quiet
import * as THREE from 'three';
import { clamp, smooth, rngOf, TAU } from './core.js';
import { Acc, blob } from './plants.js';
const { sin, cos, hypot, floor, max } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

// which way a place faces the light: more than half as its own mass does, the rest as the whole crown. The heaps take it from the
// place they lie on, evenly, so that no heap is seen as a card
const _m = V(0, 0, 0), lean = (p, m, rad, mid, span, out) => { out.set((p.x - m.x) / rad.x, (p.y - m.y) / rad.y, (p.z - m.z) / rad.z).normalize(); _m.set((p.x - mid[0]) / span[0], (p.y - mid[1]) / span[1], (p.z - mid[2]) / span[2]).normalize(); return out.multiplyScalar(0.62).addScaledVector(_m, 0.38).normalize(); };
function heaps(A, C, R, m, rad, mid, span, ao, r, leaf, light) {
  const n = Math.round((6 + R * R * 11 / (leaf * leaf)) * (light ? 0.35 : 1)), o = r() * TAU, X = V(0, 0, 0), Y = V(0, 0, 0), N = V(0, 0, 0), P = V(0, 0, 0), Q = V(0, 0, 0), L = V(0, 0, 0), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) { const y = 1 - 1.66 * (i + 0.5) / n, a = o + i * 2.39996 + (r() - 0.5) * 0.5, c = Math.sqrt(max(0, 1 - y * y)), far = i % 4 === 1 ? 1.10 + 0.22 * r() : 1, B = R * far;      // (one in four stands well out: a twig's end)
    N.set(cos(a) * c, y, sin(a) * c); P.set(C.x + N.x * B, C.y + (y < 0 ? y * 0.62 : y) * B * 0.70, C.z + N.z * B); if (hypot((P.x - m.x) / rad.x, (P.y - m.y) / rad.y, (P.z - m.z) / rad.z) < 0.5) continue;
    // it stands half away from the mass, so that its ragged edge is what one sees against the next
    X.crossVectors(up, N); if (X.lengthSq() < 1e-3) X.set(1, 0, 0); X.normalize(); Y.crossVectors(N, X).normalize().multiplyScalar(0.75).addScaledVector(N, (r() - 0.35) * 0.9).normalize(); const w = r() * TAU, S = (1.15 * leaf + 0.30 * R) * (0.8 + 0.4 * r()) * (far > 1 ? 0.72 : 1) * (light ? 1.6 : 1), cw = cos(w), sw = sin(w), q = floor(r() * 4), base = A.count;
    for (const [e, f] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { const ex = e * cw - f * sw, ey = e * sw + f * cw; Q.set(P.x + (X.x * ex + Y.x * ey) * S, P.y + (X.y * ex + Y.y * ey) * S, P.z + (X.z * ex + Y.z * ey) * S); const l = ao(Q); A.p.push(Q.x, Q.y, Q.z); A.c.push(l, l, l); A.u.push(10 + (q % 2) * 0.5 + (e + 0.5) * 0.5, 10 + floor(q / 2) * 0.5 + (f + 0.5) * 0.5); lean(Q, m, rad, mid, span, L); A.n.push(L.x, L.y, L.z); }
    A.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
}
export function crown(pads, { tone = () => () => 1, mid = null, span = [3, 3, 3], leaf = 1, seed = 1, light = false } = {}) {
  const A = new Acc(), r = rngOf(seed * 1207 + 5), cards = [], big = 1.5 * leaf;
  for (const [x, y, z, R] of pads) { const own = 0.93 + 0.14 * r(), lit = tone(x, y, z, R), c = V(x, y, z), rad = V(R * 1.2, R * 0.86, R * 1.2), m = V(x, y - R * 0.2, z), ao = (v) => clamp((0.64 + 0.56 * (v.y - m.y) / rad.y) * lit(v) * own, 0.34, 1.26);
    const bits = [[c, 0.80]]; for (let i = 0, k = R > big ? 4 : 2; i < k; i++) { const a = i / k * TAU + r() * 1.2, d = R * (0.62 + r() * 0.26); bits.push([V(x + cos(a) * d * 1.1, y - R * (0.02 + r() * 0.24), z + sin(a) * d), 0.42 + r() * 0.16]); }
    bits.forEach(([q, f], i) => blob(A, q, R * f, m, rad, ao, r, 0.68, false, light ? (i ? 2 : 1) : i ? (R > 1.27 * big ? 1 : 2) : R < 1.9));
    const n0 = A.i.length, C = mid ? mid(x, y, z, R) : [x, y - R, z]; bits.forEach(([q, f]) => heaps(A, q, R * f, m, rad, C, span, ao, r, leaf, light)); for (const q of A.i.splice(n0)) cards.push(q); }
  // shade is cool and the light warm: painted in, whatever the hour does on top of it
  for (let i = 0; i < A.count; i++) { const a = A.c[i * 3], s = smooth((0.86 - a) / 0.4), w = smooth((a - 0.9) / 0.3); A.c[i * 3] = a * (1 - 0.18 * s + 0.07 * w); A.c[i * 3 + 1] = a * (1 - 0.02 * s + 0.02 * w); A.c[i * 3 + 2] = a * (1 + 0.16 * s - 0.10 * w); }
  const shade = A.i.length; for (const q of cards) A.i.push(q); return { geo: A.geo(true), shade };
}
export const thrift = (m, count) => { let was = null; m.onBeforeShadow = (r, o, c1, c2, g) => { if (g.drawRange.count === 0) return; was = g.drawRange; g.drawRange = { start: 0, count }; }; m.onAfterShadow = (r, o, c1, c2, g) => { if (was) { g.drawRange = was; was = null; } }; return m; };
