// A clipped hedge, as it stands between road and pavement along the wide streets of Tokyo: a green wall as high as one's hip with a flat
// back, a little lumpy where the shears went by, and single sprigs that have grown out of it since.
//
//   W.add(hedge([[x, z], ...], { h: 1.5, w: 1.6, seed: 3 }), 0, 0)      along these points (metres of the world, or of the group it is put in), its foot at 0
//     leaf    four greens        thick   sprigs to a metre        ends    false: it runs on beyond both ends, they need no leaves
//     bloom   four colours of an azalea in flower: heads of blossom in drifts all over it, green between them (then it is a group of two)        full  how much of it flowers (0.6)
//   bough([[x, y, z, R], ...], { colours, leaf, seed, even })      leaves without a tree, masses of R metres: what hangs into a picture from its edge
//                                       even: 0.3 takes back the dark underside of each mass, where many of them are to look like one; plump: how much taller they are
//                                       than the flat clouds of a crown: leaves that hang
//   twigs([[from, to, R0, R1, n], ...], { ...the same, bark })       the same as it grows: along twigs that come from outside the picture, n tufts on each,
//                                       R0 metres large where it begins, R1 at its tip
//   inShade(o, { sun, sky, tint })      the green of a street mostly stands in the shade of its houses: how much of the sun reaches it, how much of
//                                       the sky (numbers, or { value } where the hours pass)
import * as THREE from 'three';
import { mesh, Kit, craft } from 'models/core.js';
import { Acc, leafMat } from 'models/plants.js';
import { crown, thrift } from 'models/crown.js';
import { rng, lerp, smooth, clamp } from './land.js';

const { sin, cos, floor, hypot, PI } = Math, GREENS = [0x35542f, 0x294527, 0x426638, 0x51773f];
const hash = (x, y, z) => { const s = sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - floor(s); };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = smooth(x - i), g = smooth(y - j), h = smooth(z - k), a = (p, q, s) => hash(i + p, j + q, k + s); return lerp(lerp(lerp(a(0, 0, 0), a(1, 0, 0), f), lerp(a(0, 1, 0), a(1, 1, 0), f), g), lerp(lerp(a(0, 0, 1), a(1, 0, 1), f), lerp(a(0, 1, 1), a(1, 1, 1), f), g), h); };
// from the foot on the left over the back to the foot on the right: [across, up, how much light comes there]
const SHAPE = [[-0.47, 0, 0.36], [-0.50, 0.34, 0.60], [-0.50, 0.72, 0.86], [-0.40, 0.94, 1.04], [-0.14, 1.0, 1.10], [0.14, 1.0, 1.10], [0.40, 0.94, 1.04], [0.50, 0.72, 0.86], [0.50, 0.34, 0.60], [0.47, 0, 0.36]], N = SHAPE.length;

export function hedge(line, { h = 1.5, w = 1.6, seed = 3, leaf = GREENS, thick = 5, step = 0.62, ends = true, bloom = null, full = 0.6, name = 'hedge' } = {}) {
  const r = rng(seed), A = new Acc(), S = []; let L = 0;
  for (let i = 1; i < line.length; i++) { const [x0, z0] = line[i - 1], [x1, z1] = line[i], l = hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)); for (let j = i > 1 ? 1 : 0; j <= n; j++) S.push([lerp(x0, x1, j / n), lerp(z0, z1, j / n), (x1 - x0) / l, (z1 - z0) / l]); L += l; }
  const at = (q, [a, b]) => { const [x, z, tx, tz] = q, X = x - tz * a * w, Z = z + tx * a * w, d = (noise(X * 1.15 + seed, b * 1.6, Z * 1.15) - 0.5) * 0.34 + (noise(X * 3.1, b * 4 + seed, Z * 3.1) - 0.5) * 0.16, o = Math.abs(a) > 0.3 ? Math.sign(a) : 0; return new THREE.Vector3(X - tz * o * d, Math.max(0, b * h + (b > 0.8 ? d * 0.8 : 0)), Z + tx * o * d); };
  const P = S.map((q) => SHAPE.map((s) => at(q, s))), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), m = S.length;
  const side = SHAPE.map((_, j) => { const p = SHAPE[Math.max(0, j - 1)], q = SHAPE[Math.min(N - 1, j + 1)]; return new THREE.Vector3((p[1] - q[1]) * h, (q[0] - p[0]) * w, 0).normalize(); });      // (as it would be without its lumps: [across, up])
  const normal = (i, j) => { a.subVectors(P[Math.min(m - 1, i + 1)][j], P[Math.max(0, i - 1)][j]); b.subVectors(P[i][Math.min(N - 1, j + 1)], P[i][Math.max(0, j - 1)]); const [, , tx, tz] = S[i], c = side[j]; return n.crossVectors(b, a).normalize().multiplyScalar(0.45).add(a.set(-tz * c.x, c.y, tx * c.x).multiplyScalar(0.55)).normalize(); };
  for (let i = 0; i < m; i++) for (let j = 0; j < N; j++) { const p = P[i][j], q = normal(i, j), t = SHAPE[j][2] * (0.80 + 0.26 * noise(p.x * 0.9, p.y, p.z * 0.9)); A.p.push(p.x, p.y, p.z); A.n.push(q.x, q.y, q.z); A.c.push(t, t, t); A.u.push(0, 0); if (i && j) { const c = i * N + j, e = c - N; A.i.push(e - 1, e, c - 1, c - 1, e, c); } }
  if (ends) for (const i of [0, m - 1]) { const e = i ? 1 : -1, c = A.count, [, , tx, tz] = S[i]; for (let j = 0; j < N; j++) { const p = P[i][j], t = SHAPE[j][2] * 0.86; A.p.push(p.x + tx * e * 0.06, p.y, p.z + tz * e * 0.06); A.n.push(tx * e, 0.2, tz * e); A.c.push(t, t, t); A.u.push(0, 0); } for (let j = 1; j < N - 1; j++) e > 0 ? A.i.push(c, c + j, c + j + 1) : A.i.push(c, c + j + 1, c + j); }
  // the sprigs: most of them on its back and along its shoulders, where the light is
  const X = new THREE.Vector3(), Z = new THREE.Vector3(), T = new THREE.Vector3(), sprig = (B, p, q, size, t, up, lean) => { const d = floor(r() * 4), u0 = (d % 2) * 0.5, v0 = floor(d / 2) * 0.5;
    T.set(r() - 0.5, r() - 0.35, r() - 0.5); Z.copy(q).multiplyScalar(up + r() * 0.35).addScaledVector(T, lean).normalize(); X.crossVectors(Z, q).normalize(); const c = B.count; for (const [f, g] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { B.p.push(p.x + X.x * f * size + Z.x * (g - 0.3) * size, Math.max(0.02, p.y + X.y * f * size + Z.y * (g - 0.3) * size), p.z + X.z * f * size + Z.z * (g - 0.3) * size); B.n.push(q.x * 0.7, q.y * 0.7 + 0.3, q.z * 0.7); B.c.push(t, t, t); B.u.push(10 + u0 + (f + 0.5) * 0.5, 10 + v0 + g * 0.5); } B.i.push(c, c + 1, c + 2, c, c + 2, c + 3); };
  for (let k = 0; k < L * thick; k++) { const i = Math.min(m - 1, floor(r() * m)), j = 1 + floor(r() * (N - 2)), size = 0.40 + r() * 0.34; sprig(A, P[i][j], normal(i, j), size, SHAPE[j][2] * (0.90 + r() * 0.30), 0.42, 1.3); }
  const o = mesh(A.geo(true), leafMat(leaf, 'small', { seed: 5, wind: [0.025, 1.6] })); o.name = name; if (!bloom) return o;
  // heads of blossom, lying close on its back and its sides, many where a drift of them is, none beside it
  const F = new Acc(), v = new THREE.Vector3(); for (let k = 0; k < L * 26 * full; k++) { const x = r() * (m - 1), y = 1 + r() * (N - 3), i = floor(x), j = floor(y), p = v.copy(P[i][j]).lerp(P[i + 1][j], x - i).lerp(a.copy(P[i][j + 1]).lerp(P[i + 1][j + 1], x - i), y - j); if (noise(p.x * 0.55 + seed, p.y * 0.8, p.z * 0.55) < 0.62 - 0.45 * full) continue; const w = p.clone(), q = normal(i, j).clone(); sprig(F, w.addScaledVector(q, 0.05), q, 0.30 + r() * 0.26, SHAPE[j][2] * (0.88 + r() * 0.3), 0.10, 1.5); }
  const g = new THREE.Group(), f = mesh(F.geo(true), leafMat(bloom, 'blossom', { seed: 11, wind: [0.025, 1.6], near: true })); f.name = 'blossom on it'; f.castShadow = false; g.add(o, f); g.name = name; return g;
}

export function bough(pads, { colours = GREENS, leaf = 0.4, seed = 1, sway = 0.05, even = 0, plump = 1 } = {}) { const T = crown(plump === 1 ? pads : pads.map(([x, y, z, R]) => [x, y / plump, z, R]), { seed, leaf, span: [3, 2.6, 3], ...(even ? { tone: (x, y, z, R) => (v) => 1 - even * (v.y - y) / R } : {}) }), o = thrift(mesh(T.geo, leafMat(colours, 'fine', { seed: 5, wind: [sway, 2], near: true })), T.shade); o.scale.y = plump; o.name = 'bough'; return o; }

export function twigs(list, { seed = 1, droop = 0.5, bark = 0x3a3230, ...how } = {}) {
  const r = rng(seed * 17 + 3), pads = [], k = new Kit(6), A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), at = (a, b, l, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + droop * l * 0.8 * t * (1 - t), lerp(a[2], b[2], t)];
  for (const [a, b, R0, R1, n = 5] of list) { const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = []; for (let i = 0; i <= 6; i++) q.push(new THREE.Vector3(...at(a, b, l, i / 6))); k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 8, 0.035 + l * 0.004, 5), bark, 0, 0, 0, 0);
    for (let i = 0; i < n; i++) { const t = (i + 0.35 + r() * 0.4) / n, R = lerp(R0, R1, t) * (0.82 + 0.36 * r()), [x, y, z] = at(a, b, l, t); pads.push([x + (r() - 0.5) * R * 1.1, y + (r() - 0.35) * R * 1.2, z + (r() - 0.5) * R * 1.4, R]); } }
  const o = new THREE.Group(); o.add(bough(pads, { seed, ...how })); const w = craft(k.geo(0)); w.name = 'twigs'; w.castShadow = false; o.add(w); return o;
}

// (one copy of a material for all that stand in the same shade)
const made = [], num = (v) => typeof v === 'object' ? v : { value: v };
export function inShade(o, { sun = 0.3, sky = 1, tint = 0xffffff } = {}) {
  o.traverse((m) => { if (!m.isMesh) return; const a = m.material; let q = made.find((e) => e.a === a && e.sun === sun && e.sky === sky && e.tint === tint); if (!q) { const c = a.clone(), S = num(sun), K = num(sky); c.color.multiply(new THREE.Color(tint)); c.defines = { ...(a.defines || {}), LOOK_GROUND: '' };      // (and no sky on its edges, look.js)
    c.customProgramCacheKey = () => a.customProgramCacheKey.call(a) + ' in shade'; made.push(q = { a, sun, sky, tint, c });
    c.onBeforeCompile = function (s, r) { a.onBeforeCompile.call(this, s, r); s.uniforms.ihS = S; s.uniforms.ihK = K; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ihS, ihK;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= ihS; reflectedLight.directSpecular *= ihS; reflectedLight.indirectDiffuse *= ihK;'); }; } m.material = q.c; }); return o;
}
