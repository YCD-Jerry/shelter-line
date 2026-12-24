// The thing in the middle of the bowl, after the film: one great stone broken in two steps. Whoever comes sees its broken face,
// flat, upright and in the shade, streaked where the water runs down; on the left a pale slab goes down into its own rubble, with a dark
// hollow under its corner; behind the ledge with the moss the other, higher half stands with its slanting side to the light.
// And a very old tree rides on it: the trunk comes down over the right-hand end to the ground like rope, roots go over the
// stone, and the crown, wider than it is high, reaches far out on the left and hangs down on the right nearly to the grass.
//
//   shintai({ hour })     hour: 'summer' (green)   'autumn' (gone to bronze and gold)   'rain' (dark, blue-green)
//             light: true   a quarter of the triangles, for its image in the water (engine/mirror.js) or for far away
//
// Built in its own directions, u to the right, y up, v toward whoever comes along the way (+x +z), and turned at the end.
// The numbers are read off the still: 54 of its (four times enlarged) points are a metre, so the tree is 20 m high and 32 wide.
import * as THREE from 'three';
import { mesh, once, rng, clamp, smooth, lerp, TAU } from 'models/core.js';
import { Acc, blob, leafMat, barkMat } from 'models/plants.js';
import { rockFinish, crackGeo, asRock } from 'models/rocks.js';
import { carve, plane, body, noise, facets } from 'models/carve.js';

const { sin, cos, hypot, abs, floor, max, min, pow, PI } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the stone
const FACE = [0.16, -0.02, 1], wall = plane(FACE, [0, 2, 3.2]);
const LOW = body(wall, plane([0.15, 1, -0.05], [-3.6, 4.2, 3.4]), plane([-0.56, 0.32, 0.76], [-4.0, 3.6, 3.8]), plane([-0.30, 0.95, 0.10], [-6.0, 3.6, 2.0]), plane([-0.74, 0.66, 0.12], [-9.0, 2.35, 0.6]), plane([-1, 0.04, 0.1], [-9.6, 1.2, 0]), plane([-0.05, 0.12, -1], [0, 2, -2.4]), plane([-0.7, 0.3, -0.7], [-7.8, 2.0, -1.8]), plane([0.94, 0.12, 0.34], [0.55, 3.6, 3.1]), plane([0, -1, 0], [0, -1, 0]));
const HIGH = body(plane([0.17, 0.03, 1], [0, 2, 2.86]), plane([-0.70, 0.34, 0.60], [-0.1, 3.72, 2.8]), plane([0.25, 0.95, 0.12], [2.2, 7.9, 1]), plane([0.98, 0.14, 0.10], [4.35, 3, 0]), plane([0.70, 0.16, 0.70], [4.0, 3, 2.1]), plane([0.62, 0.32, -0.74], [3.3, 3, -4.7]), plane([0.05, 0.24, -1], [0, 2, -5.8]), plane([-0.75, 0.42, -0.50], [-3.6, 3.4, -4.2]), plane([-0.30, 0.90, -0.30], [-1.2, 6.6, -3.0]), plane([0, -1, 0], [0, -1, 0]));
// what is missing: the hollow under the corner, a roof of stone over it that rests on both sides
const HOLLOW = body(plane([0.36, 1, -0.55], [-4.9, 1.95, 3.9]), plane([-0.36, 1, -0.62], [-4.9, 1.95, 3.9]), plane([0, 0.10, -1], [0, 0, -0.6]), plane([0, -1, 0], [0, -1.5, 0]));
const stone = (x, y, z) => { let d = min(LOW(x, y, z), HIGH(x, y, z)); d = max(d, -HOLLOW(x, y, z)); if (d < 0.7 && d > -0.7) { const w = wall[0] * x + wall[1] * y + wall[2] * z - wall[3], calm = w > -0.4 ? 0.30 : 1; d -= calm * (0.75 * facets(x, y * 0.8, z, 2.6) + 0.26 * facets(x + 9, y, z, 1.0));  } return d; };

const MOSS = [0.44, 0.52, 0.20];
// pale where it is broken and the light finds it; the broken face cooler and darker, with what the water has carried down it
function paint([x, y, z], n, wear, deep) {
  const face = smooth((n[2] - 0.55) / 0.35) * smooth((x + 5.2) / 0.5), s1 = noise(x * 1.5 + 3, y * 0.10, 1), s2 = noise(x * 4.2, y * 0.22, 5), s3 = noise(x * 9, y * 0.4, 9), run = clamp(0.6 * s1 + 0.3 * s2 + 0.1 * s3);
  let t = lerp(1.10, 0.62, face) * (0.92 + 0.16 * noise(x * 0.5, y * 0.5, z * 0.5)), c = [t, t * 0.99, t * 0.98];
  if (face > 0) { const teal = smooth((s1 - 0.52) / 0.2) * face, brown = smooth((0.44 - s1) / 0.16) * smooth((x + 3) / 2) * face, violet = smooth((-0.5 - x) / 2) * face, dark = face * smooth((s2 - 0.55) / 0.25) * smooth(y / 2);
    c = [c[0] * (1 - 0.20 * teal + 0.06 * brown - 0.03 * violet), c[1] * (1 + 0.02 * teal - 0.10 * brown - 0.05 * violet), c[2] * (1 + 0.06 * teal - 0.18 * brown + 0.10 * violet)].map(v => v * (1 - 0.26 * dark) * (0.92 + 0.2 * run)); }
  else if (n[1] < 0.75) { const d = 0.16 * smooth((s2 - 0.6) / 0.2) * (1 - max(0, n[1])); c = c.map((v, i) => v * (1 - d * [1, 0.95, 0.85][i])); }
  c = c.map((v, i) => lerp(v, [1.30, 1.28, 1.24][i], 0.8 * wear * smooth(y / 1.2)) * (1 - [0.80, 0.78, 0.72][i] * pow(deep, 1.3)));
  const wet = 1 - 0.30 * smooth((0.9 - y) / 1.1), m = clamp(smooth((n[1] - 0.72) / 0.2) * smooth((noise(x * 0.9, y, z * 0.9) + 0.5 * noise(x * 3, y, z * 3) - 0.62 - 0.12 * (x < -4 ? 1 : 0)) / 0.2) + 0.5 * smooth(n[1] + 0.8) * smooth((0.25 - y) / 0.5) * smooth((noise(x * 1.2, 0, z * 1.2) - 0.35) / 0.2));
  return c.map((v, i) => 0.74 * lerp(v * wet, MOSS[i] * (0.75 + 0.5 * noise(x * 5, y * 5, z * 5)) * (1 - 0.6 * deep), m * 0.85));
}
// (door.js: a stone put together from hewn blocks, each a handful of planes [nx, ny, nz, how far out], at: where, turn: [round z, round y])
const WEAR = 26, blocks = (L) => L.map(b => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, b.turn[1], b.turn[0], 'YZX')).setPosition(...b.at); return { ...b, pl: b.pl.map(([x, y, z, d]) => { const l = hypot(x, y, z); return [x / l, y / l, z / l, d]; }), m, inv: m.clone().invert() }; });
function hewn(b, k, thin = 1, dark = () => 0) {
  const g = new THREE.SphereGeometry(1, Math.round(b.seg * thin), Math.round(b.seg * 0.6 * thin)), P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3), n = V(0, 0, 0), p = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let s = 0, best = -9, id = 0; n.set(0, 0, 0);
    b.pl.forEach((q, j) => { const d = (x * q[0] + y * q[1] + z * q[2]) / q[3]; if (d > best) { best = d; id = j; } if (d > 0) { s += pow(d, WEAR); const w = pow(d, WEAR - 1) / q[3]; n.x += q[0] * w; n.y += q[1] * w; n.z += q[2] * w; } });
    const R = pow(s, -1 / WEAR); p.set(x * R, y * R, z * R).applyMatrix4(b.m); n.normalize().transformDirection(b.m); P.setXYZ(i, p.x, p.y, p.z); N.setXYZ(i, n.x, n.y, n.z);
    // light where it faces up, dark toward the ground and in the hollow under the slab
    const t = (0.70 + 0.16 * clamp(p.y / 4) + 0.20 * n.y) * (0.93 + 0.14 * ((id * 0.618 + k * 0.37) % 1)) * (1 - dark(p)) * lerp(0.7, 1, smooth((p.y + 0.4) / 1.3)); C[i * 3] = t; C[i * 3 + 1] = t * 0.99; C[i * 3 + 2] = t; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g;
}
const _q = V(0, 0, 0), inside = (x, y, z, B = stone) => typeof B === 'function' ? B(x, y, z) < 0 : B.some(b => { _q.set(x, y, z).applyMatrix4(b.inv); let s = 0; for (const q of b.pl) { const d = (_q.x * q[0] + _q.y * q[1] + _q.z * q[2]) / q[3]; if (d > 0) s += pow(d, WEAR); if (s > 1) return false; } return true; });
const topOf = (x, z, from = 7, B = stone) => { if (inside(x, from, z, B)) return from; for (let y = from; y > -0.3; y -= 0.12) if (inside(x, y, z, B)) return y + 0.06; return -0.3; };

const STONE = () => once('shintaistone', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0xd2c6b2, vertexColors: true, roughness: 0.95 }), { dust: 0x8f9a62, dustK: 0.34, crack: 0x4a463e, bump: 1.25, size: 5.2, low: 1.3 }));
const BROKEN = () => once('shintaibroken', () => rockFinish(new THREE.MeshStandardMaterial({ color: new THREE.Color(0xd8d0c4).multiplyScalar(1.35), vertexColors: true, roughness: 0.95 }), { dust: 0x8f9a62, dustK: 0.06, crack: 0xa8a39c, bump: 0.75, size: 7, low: 1.9, joints: 0 }));
// the rubble: slabs off the same stone, the big ones along the low end, small ones all round   [u, v, how big, how flat, turned, tipped]
const RUBBLE = [[-6.5, 4.0, 1.55, 0.72, 0.4, 0.2], [-8.7, 3.0, 1.35, 0.62, 1.9, -0.15], [-10.7, 1.5, 1.6, 0.6, 2.8, 0.1], [-4.5, 5.0, 1.05, 0.7, 4.0, 0.25], [-12.5, 2.4, 0.95, 0.7, 5.1, 0], [-2.6, 4.7, 0.7, 0.7, 0.9, 0.3], [-13.6, 0.6, 0.7, 0.7, 2.2, 0.1], [-9.9, 4.4, 0.7, 0.7, 3.3, 0.2], [-7.6, 5.2, 0.55, 0.75, 1.2, 0], [-0.9, 4.6, 0.42, 0.7, 5.6, 0.1], [0.9, 4.3, 0.5, 0.6, 2.7, 0.15], [2.1, 4.9, 0.32, 0.7, 0.3, 0], [7.6, 3.1, 0.42, 0.6, 1.1, 0.1], [6.3, 4.4, 0.30, 0.6, 4.4, 0], [-11.4, -1.6, 1.2, 0.7, 0.2, 0.1], [-6.4, -4.6, 1.3, 0.7, 1.4, 0.2], [-1.5, -7.4, 1.0, 0.7, 3.6, 0.1], [3.4, -6.9, 0.8, 0.7, 5.0, 0.2], [6.2, -3.4, 0.9, 0.7, 2.0, 0.1], [-8.6, -3.0, 0.6, 0.7, 4.1, 0]];
const rock = (light) => once('shintairock' + (light ? 'light' : ''), () => { const L = [carve(stone, [-10.6, -0.7, -7], [5.6, 8.6, 4.8], light ? 0.55 : 0.21, paint)];
  RUBBLE.forEach(([u, v, k, fl, ry, tip], i) => { const s = crackGeo(31 + i % 7, k > 0.9 && !light ? 26 : 14, k > 0.9 ? 40 : 24), m = new THREE.Matrix4().compose(V(u, k * fl * 0.35 - 0.1, v), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, ry, tip * 0.7)), V(k * 1.25, k * fl, k)), c = s.attributes.color; for (let j = 0; j < c.count; j++) { const t = c.getX(j) * 0.92; c.setXYZ(j, t * 0.8, t * 0.8, t * 0.79); } s.applyMatrix4(m); L.push(s); }); return join(L); });

// ---------------------------------------------------------------- the wood: ribbed, as a trunk is that has grown over its own roots
// a limb through pts; rad(t) how thick; rib: how deep the furrows; the ribs wind a little
function limb(A, pts, rad, { n = 9, per = 5, rib = 0.14, wind = 0.6, ph = 0, u = 2, lit = 1 } = {}) {
  if (A.light) { if (n < 9) return; n = 6; per = 3; } const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), S = max(2, (pts.length - 1) * per), F = c.computeFrenetFrames(S, false), L = c.getLength(), base = A.count, p = V(0, 0, 0), q = V(0, 0, 0);
  for (let s = 0; s <= S; s++) { const t = s / S, R = rad(t); c.getPointAt(t, p); for (let k = 0; k <= n; k++) { const a = k / n * TAU, w = sin(a * 4 + ph + t * wind * 6) * 0.6 + sin(a * 7 + ph * 2 - t * 5) * 0.4, f = 1 + rib * w, cs = cos(a), sn = sin(a), B = F.binormals[s], N = F.normals[s]; q.set(N.x * cs + B.x * sn, N.y * cs + B.y * sn, N.z * cs + B.z * sn);
      A.p.push(p.x + q.x * R * f, p.y + q.y * R * f, p.z + q.z * R * f); A.n.push(q.x, q.y, q.z); A.u.push(k / n * u, t * L / 2.6); const m = clamp(q.y * 0.9 + 0.15) * smooth((8 - p.y) / 5), v = lit * (1.0 + 0.26 * w) * (0.80 + 0.30 * clamp(q.y * 0.5 + 0.5)); A.c.push(v * (1 - 0.30 * m), v * (1 + 0.10 * m), v * (1 - 0.42 * m)); } }
  for (let s = 0; s < S; s++) for (let k = 0; k < n; k++) { const a = base + s * (n + 1) + k, b = a + n + 1; A.i.push(a, a + 1, b, a + 1, b + 1, b); } return c;
}

// ---------------------------------------------------------------- the tree
// what the crown fills, seen from the front: how far left and right it goes at each height
const LEFT = [[0.8, 9.5], [2, 6], [4.6, 5], [5.2, -5.5], [6, -11.6], [7.6, -12.4], [9, -11.9], [10.4, -10.8], [12, -7.8], [13.1, -4.2], [15, -2.9], [16.9, 0.0], [18.6, 1.0], [19.4, 2.0]], RIGHT = [[0.8, 16], [2, 17], [4, 17.6], [6, 17.4], [7.3, 15.8], [8.7, 16.7], [10.9, 17.3], [13, 16.0], [13.8, 14.2], [15.7, 13.4], [17.4, 11.6], [18.6, 9.6], [19.4, 8.4]];
const at = (L, y) => { if (y <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (y <= L[i][0]) return lerp(L[i - 1][1], L[i][1], (y - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L[L.length - 1][1]; };
// where the masses of leaves sit: thrown over that shape, the big ones first, none in another; low down only behind and at the
// far end of the right side, so that the broken face, the trunk and the long low limb stay free. [u, y, v, size]
const PADS = (() => { const r = rng(41), L = [], fits = (u, y, v, R, k) => L.every(q => hypot(q[0] - u, (q[1] - y) * 1.35, q[2] - v) > k * (q[3] + R)), free = (u, y, v, R) => { const low = y - 0.6 * R; if (low < 0.4) return false; if (u < 4.5 && v > 0.5 && low < 6.4 + 0.10 * max(0, v)) return false; if (u < 4.5 && v <= 0.5 && low < 4.6 + (u > -5.5 ? 3 : 0)) return false; if (u >= 4.5 && u - 0.9 * R < 12.4 && low < 6.6 && v + 0.9 * R > -0.2) return false; return true; };
  for (const [R0, n, k] of [[3.0, 900, 0.74], [2.3, 1500, 0.70], [1.6, 2500, 0.66], [1.0, 1800, 0.70]]) for (let i = 0; i < n; i++) { const y = 1.4 + 18.2 * r(), a = r() * TAU, l = at(LEFT, y) + R0 * 0.62, h = at(RIGHT, y) - R0 * 0.62; if (h < l) continue; const c = (l + h) / 2, w = (h - l) / 2, b = min(0.62 * w + 1, 8.6), R = R0 * (0.85 + 0.3 * r()), s = 0.86 + 0.16 * r(), u = c + w * cos(a) * s, v = -1.2 + b * sin(a) * s; if (free(u, y, v, R) && fits(u, y, v, R, k)) L.push([u, y, v, R]); }
  return L; })();
const FORK = V(4.3, 7.6, 0.6);
// how each main limb leaves the fork, and where it has got to; the last three are the bare ones on the right that one sees whole
const LIMBS = [[[3.9, 10.2, 0.2], [4.3, 13.6, -0.6], [4.4, 16.6, -0.8]], [[1.6, 9.0, -0.4], [-2.6, 9.8, -0.8], [-7.6, 9.0, -0.8]], [[1.8, 10.0, -1.6], [-0.2, 12.6, -2.6]], [[5.4, 10.4, 1.6], [6.6, 13.4, 3.2]], [[5.4, 9.8, -1.6], [8.4, 13.2, -3.0]],
  [[6.0, 6.0, 1.7], [8.5, 6.6, 1.9], [10.6, 7.4, 1.2], [12.4, 8.6, 0.4], [14.6, 9.4, -0.4]], [[5.8, 5.4, 1.2], [8.2, 5.7, 0.2], [10.4, 6.9, -1.0], [12.4, 7.9, -2.2]], [[5.9, 3.75, 2.2], [7.3, 4.05, 2.7], [9.2, 3.9, 2.8], [10.7, 3.0, 2.6], [12.3, 2.3, 2.2], [14.0, 2.35, 1.6], [15.2, 3.0, 1.2]]];
const FROM = [null, null, null, null, null, [4.35, 5.2, 1.7], [4.2, 4.8, 1.2], [4.0, 3.3, 2.0]], THICK = [0.62, 0.60, 0.50, 0.46, 0.52, 0.36, 0.30, 0.34];

// heaps of small leaves laid over a mass like shingles. The light falls on them as on the mass and on the whole crown, evenly over
// each: no heap is seen as a card
function dabs(A, C, R, m, rad, mid, ao, r, light) {
  const n = Math.round((6 + R * R * 11) * (light ? 0.35 : 1)), o = r() * TAU, X = V(0, 0, 0), Y = V(0, 0, 0), N = V(0, 0, 0), P = V(0, 0, 0), Q = V(0, 0, 0), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) { const y = 1 - 1.66 * (i + 0.5) / n, a = o + i * 2.39996 + (r() - 0.5) * 0.5, c = Math.sqrt(max(0, 1 - y * y)); N.set(cos(a) * c, y, sin(a) * c); const far = i % 4 === 1 ? 1.10 + 0.22 * r() : 1, B = R * far; P.set(C.x + N.x * B, C.y + (y < 0 ? y * 0.62 : y) * B * 0.70, C.z + N.z * B);        // (one in four stands well out: a twig's end, by which the outline is broken) if (hypot((P.x - m.x) / rad.x, (P.y - m.y) / rad.y, (P.z - m.z) / rad.z) < 0.56) continue;
    // it stands half away from the mass, so that its ragged edge is what one sees against the next
    X.crossVectors(up, N); if (X.lengthSq() < 1e-3) X.set(1, 0, 0); X.normalize(); Y.crossVectors(N, X).normalize().multiplyScalar(0.75).addScaledVector(N, (r() - 0.35) * 0.9).normalize(); const w = r() * TAU, S = (1.15 + 0.30 * R) * (0.8 + 0.4 * r()) * (far > 1 ? 0.72 : 1) * (light ? 1.6 : 1), cw = cos(w), sw = sin(w), q = floor(r() * 4), base = A.count;
    for (const [e, f] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { const ex = e * cw - f * sw, ey = e * sw + f * cw; Q.set(P.x + (X.x * ex + Y.x * ey) * S, P.y + (X.y * ex + Y.y * ey) * S, P.z + (X.z * ex + Y.z * ey) * S); const l = ao(Q); A.p.push(Q.x, Q.y, Q.z); A.c.push(l, l, l); A.u.push(10 + (q % 2) * 0.5 + (e + 0.5) * 0.5, 10 + floor(q / 2) * 0.5 + (f + 0.5) * 0.5); lean(Q, m, rad, mid, X.clone()).toArray(A.n, A.n.length); }
    A.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
}
// which way a place in the crown faces the light: half as its own mass does, half as the whole crown
const _m = V(0, 0, 0), lean = (p, m, rad, mid, out) => { out.set((p.x - m.x) / rad.x, (p.y - m.y) / rad.y, (p.z - m.z) / rad.z).normalize(); _m.set((p.x - mid.x) / 14, (p.y - mid.y) / 9, (p.z - mid.z) / 9).normalize(); return out.multiplyScalar(0.62).addScaledVector(_m, 0.38).normalize(); };

const tree = (light) => once('shintaitree' + (light ? 'light' : ''), () => {
    const r = rng(1207), wood = new Acc(), leaves = new Acc(); wood.light = light;
    // the trunk: stems grown into one another, down over the end of the stone, and more of them out of its top
    const stems = [[[3.0, -0.8, 3.7], [3.45, 0.4, 3.2], [3.6, 1.8, 2.85], [3.95, 3.4, 2.6], [4.45, 5.0, 2.1], [4.55, 6.4, 1.5], [4.35, 7.8, 0.8], [4.2, 9.0, 0.4]], [[5.1, -0.8, 2.9], [4.35, 0.5, 2.6], [4.05, 1.9, 2.45], [4.35, 3.6, 2.1], [4.85, 5.2, 1.5], [4.7, 6.8, 1.0], [4.5, 8.2, 0.6]], [[4.35, -0.7, 3.9], [3.95, 0.35, 3.45], [3.75, 1.5, 3.1], [3.3, 2.9, 2.95], [3.05, 4.3, 2.75], [3.3, 5.7, 2.4], [3.8, 7.0, 1.7], [4.1, 8.2, 0.8]], [[5.3, -0.7, 0.9], [4.7, 0.7, 0.8], [4.6, 3.0, 0.5], [4.6, 5.4, 0.3], [4.3, 7.8, 0.3]], [[1.4, 6.9, 0.2], [2.4, 7.9, 0.4], [3.4, 8.5, 0.5], [4.2, 9.6, 0.3]], [[2.2, 6.7, -2.4], [2.9, 7.7, -1.4], [3.7, 8.6, -0.3], [4.2, 9.9, 0.0]]];
    stems.forEach((S, i) => limb(wood, S.map(q => V(...q)), (t) => [0.42, 0.37, 0.19, 0.30, 0.46, 0.42][i] * (1 + 0.8 * Math.exp(-t * 9) + 0.10 * t), { n: i < 2 ? 14 : 10, per: 5, rib: 0.16, wind: 0.9, ph: i * 1.7, u: 3 }));
    const arms = LIMBS.map((L, i) => limb(wood, [FROM[i] ? V(...FROM[i]) : FORK.clone(), ...L.map(q => V(...q))], (t) => THICK[i] * (1.12 - 0.86 * t), { n: 10, per: 6, rib: 0.13, ph: i * 1.3, u: 2.4 }));
    // each mass of leaves by a branch from the limb that passes nearest, sinuous, never straight
    for (const [x, y, z, R] of PADS) { let k = 0, bt = 0.4, bd = 1e9; arms.forEach((c, i) => { for (let t = 0.3; t <= 1; t += 0.1) { const q = c.getPointAt(t), d = hypot(q.x - x, (q.y - y) * 1.3, q.z - z) + (q.y > y + 1 ? 3 : 0); if (d < bd) { bd = d; bt = t; k = i; } } }); const a = arms[k].getPointAt(bt), e = V(x, y - R * 0.15, z), m = a.clone().lerp(e, 0.45), w = THICK[k] * (1.12 - 0.86 * bt) * 0.62; m.y += 0.10 * a.distanceTo(e) * (r() < 0.6 ? 1 : -0.6); m.x += (r() - 0.5) * 0.9; m.z += (r() - 0.5) * 0.9; limb(wood, [a, m, e], (t) => w * (1 - 0.8 * t) + 0.03, { n: 6, per: 4, rib: 0.06, u: 2, ph: x }); }
    // twigs off the bare limbs
    for (const [k, t0, dx, dy, dz] of [[7, 0.35, 0.8, 1.3, -0.6], [7, 0.55, 1.4, 0.9, 0.5], [7, 0.72, 0.9, -0.9, 0.3], [5, 0.5, 1.3, 1.0, 0.8], [5, 0.75, 1.8, 0.2, 0.7], [6, 0.6, 1.2, 1.3, 0.4]]) { const a = arms[k].getPointAt(t0), e = a.clone().add(V(dx * 1.7, dy * 1.7, dz * 1.7)); limb(wood, [a, a.clone().lerp(e, 0.5).add(V(0.2, 0.25, 0)), e], (t) => 0.13 * (1 - 0.85 * t) + 0.02, { n: 5, per: 4, rib: 0, u: 1 }); }
    // the roots: over the stone, down its faces and into the ground, or straight out over the grass
    for (const [x0, z0, a0, thick, far] of [[2.2, -0.6, 2.7, 0.30, 9], [1.6, -2.0, 3.5, 0.34, 10], [2.4, -3.0, 4.4, 0.36, 10], [3.0, -2.2, 5.3, 0.32, 9], [3.6, -0.8, 6.1, 0.34, 9], [5.2, 2.6, 0.2, 0.34, 4], [4.6, 3.6, 0.9, 0.30, 3.5], [5.8, 1.0, -0.4, 0.30, 4], [4.9, 3.0, 0.5, 0.2, 5]]) {
      let a = a0, x = x0, z = z0, y = topOf(x, z, 9) + 0.2, turn = (r() < 0.5 ? -1 : 1) * (0.08 + 0.1 * r()), len = 0; const pts = [V(x - cos(a) * 0.9, y + 0.7, z - sin(a) * 0.9), V(x, y, z)];
      for (let s = 0; s < 40 && len < far; s++) { const h = max(-0.12, topOf(x, z, min(9, y + 0.6))) + thick * 0.25; if (h > y - 0.75) { y = h; pts.push(V(x, y, z)); const st = 0.55; a += turn + (r() - 0.5) * 0.3; if (r() < 0.3) turn = -turn; x += cos(a) * st; z += sin(a) * st; len += st; } else { y -= 0.55; pts.push(V(x + cos(a) * (thick * 0.3 - 0.42), y, z + sin(a) * (thick * 0.3 - 0.42))); len += 0.45; a += (r() - 0.5) * 0.2; } } { const e = pts[pts.length - 1]; pts.push(V(e.x + cos(a) * 0.5, e.y - 0.7, e.z + sin(a) * 0.5)); }
      limb(wood, pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1), (t) => thick * (0.95 * (1 - t) + 0.12), { n: 8, per: 4, rib: 0.14, ph: x0, u: 2, lit: 0.94 }); }
    // moss on the wood, where it is low and faces up
    for (let i = 0; i < wood.count; i++) { const y = wood.p[i * 3 + 1], m = clamp(smooth((wood.n[i * 3 + 1] - 0.05) / 0.6) * 0.9 + 0.5 * smooth((1.6 - y) / 1.6)) * smooth((9 - y) / 5) * smooth((noise(wood.p[i * 3] * 1.3, y * 1.3, wood.p[i * 3 + 2] * 1.3) - 0.36) / 0.25); wood.c[i * 3] *= 1 - 0.14 * m; wood.c[i * 3 + 1] *= 1 - 0.08 * m; wood.c[i * 3 + 2] *= 1 - 0.44 * m; }
    // the leaves: every mass light on top and dark beneath, all of them darker toward the trunk and on the side away from the light
    const cards = []; for (const [x, y, z, R] of PADS) { const own = 0.93 + 0.14 * r(), l = at(LEFT, y), h = at(RIGHT, y), cu = (l + h) / 2, hw = max(3, (h - l) / 2);
      const c = V(x, y, z), rad = V(R * 1.2, R * 0.86, R * 1.2), m = V(x, y - R * 0.2, z), ao = (v) => { const q = (v.y - m.y) / rad.y, deep = clamp(hypot((v.x - cu) / hw, (v.z + 1.2) / min(0.62 * hw + 1, 8.6))); return clamp((0.64 + 0.56 * q) * (0.66 + 0.42 * deep) * (0.88 + 0.22 * clamp((v.y - 5) / 13)) * (1.24 - 0.50 * smooth((v.x + 2) / 13)) * own, 0.34, 1.26); };
      const bits = [[c, 0.80]]; for (let i = 0, k = R > 1.5 ? 4 : 2; i < k; i++) { const a = i / k * TAU + r() * 1.2, d = R * (0.62 + r() * 0.26); bits.push([V(x + cos(a) * d * 1.1, y - R * (0.02 + r() * 0.24), z + sin(a) * d), 0.42 + r() * 0.16]); }
      bits.forEach(([q, f], i) => blob(leaves, q, R * f, m, rad, ao, r, 0.68, false, light ? (i ? 2 : 1) : i ? (R > 1.9 ? 1 : 2) : R < 1.9));
      const n0 = leaves.i.length; bits.forEach(([q, f]) => dabs(leaves, q, R * f, m, rad, V(cu, max(4, y - 3), -1.2), ao, r, light)); cards.push(...leaves.i.splice(n0)); }
    // shade is cool and the light warm: painted in, whatever the hour does on top of it
    for (let i = 0; i < leaves.count; i++) { const a = leaves.c[i * 3], s = smooth((0.86 - a) / 0.4), w = smooth((a - 0.9) / 0.3); leaves.c[i * 3] = a * (1 - 0.18 * s + 0.07 * w); leaves.c[i * 3 + 1] = a * (1 - 0.02 * s + 0.02 * w); leaves.c[i * 3 + 2] = a * (1 + 0.16 * s - 0.10 * w); }
    // (the masses first: its shadow is drawn from them alone, large and quiet, on the crown itself as well)
    const mass = leaves.i.length; for (const q of cards) leaves.i.push(q);
    return { wood: wood.geo(), leaves: leaves.geo(true), shade: mass };
  });
// (the leaf's colours are what the sun finds in them: far from white, or the light behind them turns them to neon)
// its shadow from a part of it
// (its furrows are all edges: the sky's light in them is kept low, as on stone)
const BARK = () => once('shintaibark', () => asRock(barkMat(0xb9b2a0).clone()));
const thrift = (m, count) => { let was = null; m.onBeforeShadow = (r, o, c1, c2, g) => { if (g.drawRange.count === 0) return; was = g.drawRange; g.drawRange = { start: 0, count }; }; m.onAfterShadow = (r, o, c1, c2, g) => { if (was) { g.drawRange = was; was = null; } }; return m; };
const LEAF = { summer: [0x5e7d55, 0x4e6e50, 0x708c5e, 0x86996c], autumn: [0xa67c30, 0x8a5a2a, 0xc79638, 0xd6b04c], rain: [0x7c9a8c, 0x6b8c84, 0x8ea996, 0xa2b69c] };


export function shintai({ hour = 'summer', light = false } = {}) {
  const g = new THREE.Group(), t = new THREE.Group(); g.name = 'rock with the tree'; t.rotation.y = -0.75 * PI; g.add(t);
  const s = mesh(rock(light), BROKEN()), T = tree(light), w = mesh(T.wood, BARK()), l = mesh(T.leaves, leafMat(LEAF[hour] || LEAF.summer, 'fine', { seed: 3, wind: [0.07, 20] })); s.name = 'split rock'; w.name = 'old wood'; l.name = 'crown'; t.add(s, w, l); thrift(l, T.shade); return g;
}
// several shapes with corners of their own made one
function join(L) { const P = [], N = [], C = [], I = []; for (const g of L) { const b = P.length / 3; for (const [k, o] of [['position', P], ['normal', N], ['color', C]]) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) o.push(a.getX(i), a.getY(i), a.getZ(i)); } for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
// for whatever else is of the same rock (door.js)
export { blocks, hewn, topOf, limb, join, STONE, LEAF };
