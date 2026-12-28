// Still water in a meadow, as it lies in a high moor: a river that winds through the grass, beside it small dark pools with
// bays and islands in them, and sedge that leans over every shore and stands in the water upside down.
//
//   const M = marsh({ x0, z0, size, river: [[x, z, half], ...], pools: [[x, z, r, turn], ...], also, rock: [x, z, r], seed })
//      M.d(x, z)       metres to the nearest shore, below 0 in the water. also(x, z): water that is there already, measured the same way
//      M.bed(d)        to be added to the height of the meadow there (0 or less): the ground lies lower round the water and in it
//      M.shore         for water({ shore: M.shore }): the edge is as fine as this picture of it, not as coarse as the ground's net
//      M.sedge(W, { h, keep, y, autumn })     what grows along it
//
// The ground's net has a line every two or three metres. If it were the net that cuts the water, every shore would be a smooth
// curve like the edge of a pill. So the ground lies a hand under the water for some steps round it, and the water ends by itself.
import * as THREE from 'three';
import { Strips, strips, once, mesh, rng, clamp, smooth, lerp } from 'models/core.js';

const TAU = Math.PI * 2;
// noise without any period, 0..1
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s + 11, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const val = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j, s), b = hash(i, j + 1, s); return lerp(a + (hash(i + 1, j, s) - a) * u, b + (hash(i + 1, j + 1, s) - b) * u, v); };
export const rough = (x, z, s = 0) => val(x, z, s) * 0.62 + val(x * 2.07 + 5.1, z * 2.07 - 3.3, s + 1) * 0.38;

const REACH = 6;      // (further than so many metres from a shore the picture says no more)
export function marsh({ x0, z0, size, river = [], pools = [], also = null, rock = null, seed = 1, step = 0.5 }) {
  const N = Math.round(size / step), F = new Float32Array(N * N).fill(REACH), B = 16, S = [];
  // the river: a smooth line through its points, wider and narrower on its way
  for (let i = 0; i < river.length - 1; i++) { const p = river[Math.max(0, i - 1)], a = river[i], b = river[i + 1], q = river[Math.min(river.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5)), at = (t) => a.map((_, k) => 0.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t)); for (let j = 0; j < n; j++) S.push([at(j / n), at((j + 1) / n)]); }
  // a pool: three rounds that have run into each other, the larger ones with an island
  const P = pools.map(([x, z, r, turn = 0], i) => { const h = (k) => hash(i, k, seed + 40), L = [[x, z, r]]; for (let k = 0; k < 2; k++) { const a = turn + (k ? Math.PI : 0) + (h(k) - 0.5) * 1.5, e = r * (0.75 + 0.5 * h(k + 2)); L.push([x + Math.cos(a) * e, z + Math.sin(a) * e, r * (0.45 + 0.35 * h(k + 4))]); } const a = h(7) * TAU; return { L, isle: r > 3.6 ? [x + Math.cos(a) * r * 0.42, z + Math.sin(a) * r * 0.42, r * (0.16 + 0.12 * h(8))] : null, x, z, R: r * 2.6 }; });
  for (let J = 0; J < N; J += B) for (let I = 0; I < N; I += B) {
    const cx = x0 + (I + B / 2) * step, cz = z0 + (J + B / 2) * step, wide = B * step * 0.71 + REACH + 5, s = S.filter(([a, b]) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((cx - a[0]) * ex + (cz - a[1]) * ez) / (ex * ex + ez * ez)); return Math.hypot(cx - a[0] - ex * t, cz - a[1] - ez * t) < wide + a[2]; }), p = P.filter(q => Math.hypot(cx - q.x, cz - q.z) < wide + q.R);
    if (!s.length && !p.length && !(also && also(cx, cz) < wide)) continue;
    for (let j = J; j < Math.min(N, J + B); j++) for (let i = I; i < Math.min(N, I + B); i++) {
      const x = x0 + i * step, z = z0 + j * step, X = x + 5.5 * (rough(x / 15, z / 15, seed) - 0.5) * 2, Z = z + 5.5 * (rough(x / 15 + 9, z / 15 + 4, seed + 7) - 0.5) * 2; let d = REACH;
      for (const [a, b] of s) { const ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((X - a[0]) * ex + (Z - a[1]) * ez) / (ex * ex + ez * ez)); d = Math.min(d, Math.hypot(X - a[0] - ex * t, Z - a[1] - ez * t) - lerp(a[2], b[2], t)); }
      for (const q of p) { let e = 0; for (const [u, v, r] of q.L) e += Math.exp(-1.4 * (Math.hypot(X - u, Z - v) - r)); e = -Math.log(e) / 1.4; if (q.isle) e = Math.max(e, q.isle[2] - Math.hypot(X - q.isle[0], Z - q.isle[1])); d = Math.min(d, e); }
      if (also) d = Math.min(d, also(x + 0.35 * (X - x), z + 0.35 * (Z - z)));
      // bays and tongues of land
      F[j * N + i] = clamp(d + 2.2 * (rough(x / 5.2, z / 5.2, seed + 3) - 0.5) + 0.9 * (val(x / 1.7, z / 1.7, seed + 5) - 0.5), -REACH, REACH); } }
  for (let i = 0; i < N; i++) F[i] = F[(N - 1) * N + i] = F[i * N] = F[i * N + N - 1] = REACH;      // (nothing beyond the edge of the picture)
  const d = (x, z) => { const u = (x - x0) / step, v = (z - z0) / step, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return REACH; const o = j * N + i; return lerp(lerp(F[o], F[o + 1], u - i), lerp(F[o + N], F[o + N + 1], u - i), v - j); };
  // (rock: an island without turf: for the water it is not there, the stone itself ends it)
  const D = new Uint8Array(N * N); for (let i = 0; i < D.length; i++) D[i] = Math.round((0.5 - (rock && Math.hypot(x0 + (i % N) * step - rock[0], z0 + Math.floor(i / N) * step - rock[1]) < rock[2] ? -REACH : F[i]) / REACH * 0.5) * 255);
  const map = new THREE.DataTexture(D, N, N, THREE.RedFormat); map.magFilter = map.minFilter = THREE.LinearFilter; map.unpackAlignment = 1; map.needsUpdate = true;
  const bed = (e) => e > 4.6 ? 0 : -(0.42 + 0.5 * smooth((-e - 0.8) / 1.6)) * (1 - smooth((e - 1.9) / 2.7));
  // clumps of sedge on the shore, close together here, a gap there; some stand in the water
  const sedge = (W, { h, keep = () => true, y = -0.34, autumn = false, much = 1 }) => {
    const r = rng(seed + 90), L = [[], [], []]; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const e = F[j * N + i]; if (e < -0.25 || e > 0.75) continue; const x = x0 + (i + r() - 0.5) * step, z = z0 + (j + r() - 0.5) * step, k = r(), t = r(), some = smooth((rough(x / 7, z / 7, seed + 21) - 0.36) * 5); if (k > (0.05 + 0.30 * some) * much || !keep(x, z)) continue; L[Math.floor(t * 3)].push([x, Math.max(h(x, z), y - 0.12), z, t * 40, 0.62 + 0.75 * some * (0.4 + r())]); }
    return L.flatMap((l, k) => l.length ? W.many(sedgeTuft(k + 1, autumn), l, { shadow: false }).map(m => { m.name = 'sedge on the shore'; return m; }) : []); };
  // a few taller plants and stones at the water's edge: n places on the shore, far from one another, each with a group round it. [[x, z, group], ...]
  const spots = (n, { apart = 14, keep = () => true, from = 0.1, to = 0.9 } = {}) => { const r = rng(seed + 130), L = []; for (let t = 0; t < 40000 && L.length < n; t++) { const i = 1 + Math.floor(r() * (N - 2)), j = 1 + Math.floor(r() * (N - 2)), e = F[j * N + i], x = x0 + i * step, z = z0 + j * step; if (e > from && e < to && keep(x, z) && L.every(q => Math.hypot(q[0] - x, q[1] - z) > apart)) L.push([x, z, L.length]); } return L; };
  return { d, bed, sedge, spots, F, N, shore: { map, box: new THREE.Vector4(x0 - step / 2, z0 - step / 2, 1 / (N * step), 1 / (N * step)), reach: REACH } };
}

// a clump: blades that stand close at the foot and bend outwards all round, dark below, straw at the tips in autumn
export const sedgeTuft = (seed, autumn) => mesh(once('sedge' + seed + !!autumn, () => {
  const r = rng(300 + seed), T = new Strips(), low = autumn ? 0x4c4420 : 0x31562c, tips = autumn ? [0xd6a84c, 0xb98236, 0xc9b264, 0x9a7c34] : [0x9cc25a, 0x7fb04a, 0xb4cf70];
  for (let i = 0; i < 15; i++) { const a = r() * TAU, ca = Math.cos(a), sa = Math.sin(a), H = 0.42 + r() * 0.5, out = (0.25 + 0.6 * r()) * H, q = r() * 0.13; T.strip([[ca * q, 0, sa * q], [ca * (q + out * 0.30), H * 0.68, sa * (q + out * 0.30)], [ca * (q + out), H * (0.95 - 0.35 * r()), sa * (q + out)]], (t) => 0.026 * (1 - 0.88 * t), [-sa, 0, ca], low, tips[i % tips.length], 0.7); }
  return T.geo(); }), strips([0.07, 0.9]), 0, 0, 0, false);
