// The bluff: the tongue of land that reaches into the lake ends in a wall of grey stone, some forty metres high (itomori.js, MAP.bluff). Water has washed it out along its joints, which all lean
// the same way: it stands in blocks, a few as wide as a house, most narrow, each broken off at a height of its own, in courses one behind the other; turf has taken hold on the ledges
// between them, and there trees stand. What broke off lies at its foot in the water.
//   const B = bluffWall(gone);    B.geo: its stone, once for every place that looks at the lake (x is s, z is r, like all of vale.js)
//   B.stand(i, t) -> [s, y, r]    a foothold for a tree near point i of the bank, t (0..1) of the way up
//   B.bushes [[s, y, r, how tall, 0..1]]    what grows along the edges of its ledges
import * as THREE from 'three';
import { once, lerp, clamp } from 'models/core.js';
import { crease, rockFinish } from 'models/rocks.js';
import { rnd } from './relief.js';
import { bank, ground, MAP } from './itomori.js';
const { sin, abs, hypot, max, PI, pow } = Math;

const hum = (x, k, o) => 0.5 + 0.5 * sin(x * k + o + 1.7 * sin(x * k * 0.43 + o));
// the courses: from where to where they reach, as shares of the whole height, and how far they stand out before the slope. The first is what fell down
const COURSES = [[-0.20, -0.01, 5.5], [-0.08, 0.27, 0.6], [0.16, 0.52, 0], [0.40, 0.78, -0.3], [0.64, 1, -0.6]];
const STONE = [0x9c9284, 0x877f79, 0xa89d8c, 0x948878, 0x7d7672].map(c => new THREE.Color(c));

export const bluffWall = (gone = false) => once('bluff' + (gone ? 2 : 1), () => {
  const B = bank(), N = B.length, r = rnd(616), R = [0]; for (let i = 1; i < N; i++) R.push(R[i - 1] + hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1])); const LEN = R[N - 1], low = MAP.lake.y;
  let lo = 0; const along = (u) => { u = clamp(u, 0, LEN); while (lo < N - 2 && R[lo + 1] < u) lo++; while (lo > 0 && R[lo] > u) lo--; const f = (u - R[lo]) / (R[lo + 1] - R[lo] || 1), p = B[lo].map((v, k) => lerp(v, B[lo + 1][k], f)), l = hypot(p[2], p[3]) || 1; p[2] /= l; p[3] /= l; return p; };
  const crest = (p) => lerp(low + 1, ground(p[0] - p[2] * 20, p[1] - p[3] * 20, gone) + 0.4, p[4]);
  // how far out the slope lies at u, t of the way up: it leans back, comes forward in buttresses and goes back in gullies
  const out = (u, t, k) => lerp(-3, 9 + 13 * hum(u, 0.047, 2) + 4 * hum(u, 0.31, 5), k) - 27 * pow(max(t, 0), 1.15) - 6 * (1 - abs(2 * hum(u, 0.19, 0) - 1)) * sin(clamp(t, 0, 1) * PI);
  const P = [], K = [], tops = COURSES.map(() => []), bushes = [], q = rnd(77);
  COURSES.forEach(([from, to, fore], k) => { const cols = []; for (let u = 0, last = 0; u < LEN - 0.01;) {
    const e = r(); let w = e < 0.55 ? 2.6 + 3.6 * r() : e < 0.85 ? 6 + 5 * r() : 11 + 7 * r(); if (u + w > LEN - 3) w = LEN - u; const um = u + w / 2, pm = along(um), top = crest(pm), high = top - low, last4 = k === 4;
    const slip = last * 0.35 + (r() - 0.5) * 2.6, z = q(), t1 = last4 ? 1 : k ? to + 0.13 * (hum(um, 0.085, k * 2.1) - 0.5) + (r() - 0.5) * 0.09 + (z < 0.17 ? 0.17 : z < 0.34 ? -0.10 : 0) : to + 0.15 * (r() + r() + r() - 1.75), face = fore * (k ? 1 : 0.5 + r()) + slip, tone = STONE[Math.floor(r() * 5)].clone().multiplyScalar(0.82 + 0.3 * r()), skew = 0.2 + 0.6 * r(), bulge = 0.15 + 0.07 * w * r(), joint = [0.2 + 1.2 * r() * r(), 0.2 + 1.2 * r() * r()], shear = 0.13 + 0.10 * (r() - 0.5), tilt = (r() - 0.5) * 0.24, chip = r() < 0.35 ? [r() < 0.5 ? 0 : 4, 0.8 + 2.4 * r()] : null, back = 0.10 + 0.30 * r(), yaw = (q() - 0.5) * 0.85 * Math.min(1, 7 / w), cut = Math.min(0.26, 0.6 / w); last = slip;      // (yaw: each block faces a little another way, so the light picks some out whole)
    const x0 = out(um, (from + t1) / 2, pm[4]) + face * pm[4], y1 = lerp(low - 1.8, top, t1), y0 = lerp(low - 1.8, top, from), h = y1 - y0, lean = 0.05 + 0.10 * r(); if (k) tops[k].push([u, u + w, x0 - lean * h * 0.5, y1, back]);
    if (k && !last4) for (let i = 0, n = Math.round(w / 3.2 * q()); i < n; i++) { const p = along(u + w * q()), d = 0.4 + 2.2 * q(); bushes.push([p[0] + p[2] * (x0 - lean * h * 0.5 - d), y1 + back * d, p[1] + p[3] * (x0 - lean * h * 0.5 - d), 1.8 + 2.6 * q() * q(), q()]); }
    [[0, -joint[0], 0.13], [cut, -0.1, 0.74], [skew, bulge, 1.08], [1 - cut, -0.1, 0.74], [1, -joint[1], 0.13]].forEach(([f, e0, dark], c) => { const V = [], e = e0 + (f - 0.5) * w * yaw, y = y1 + (f - 0.5) * w * tilt - (chip && abs(chip[0] - c) < 2 ? chip[1] * (chip[0] === c ? 1 : 0.8) : 0), j1 = 0.4 * (r() - 0.5), j2 = 0.5 * (r() - 0.5), foot = k > 1 ? 0.62 : 0.46;
      // [how high, how far out, how light]: its foot (hidden in the turf, or under water), its face, the worn upper edge, the ledge behind it
      for (const [yy, xx, li] of [[y0, x0 + lean * h * 0.5 + e, foot], [lerp(y0, y, 0.42), x0 + lean * h * 0.1 + e + j1, 0.80], [lerp(y0, y, 0.74), x0 - lean * h * 0.25 + e + j2, 0.96], [y - 0.7, x0 - lean * h * 0.45 + e, 1.08], [y, x0 - lean * h * 0.5 - 0.9 + e * 0.5, 1.12], [y + back * 8 + (last4 ? -1.6 : 0), x0 - lean * h * 0.5 - 9, 0.9]]) {
        const p = along(u + w * f + shear * (yy - lerp(y0, y1, 0.6))), g = li * dark; V.push([p[0] + p[2] * xx, yy, p[1] + p[3] * xx, tone.r * g, tone.g * g, tone.b * g]); } cols.push(V); });
    u += w; }
    for (let i = 0; i + 1 < cols.length; i++) for (let j = 0; j + 1 < cols[i].length; j++) { const a = cols[i][j], b = cols[i + 1][j], c = cols[i][j + 1], d = cols[i + 1][j + 1]; for (const q of [a, c, b, b, c, d]) { P.push(q[0], q[1], q[2]); K.push(q[3], q[4], q[5]); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); crease(g, 30);
  const stand = (i, t) => { const u = R[i], p = along(u), k = t < 0.40 ? 1 : t < 0.65 ? 2 : t < 0.88 ? 3 : 4, [, , x, y, back] = tops[k].find(q => u <= q[1]) || tops[k][tops[k].length - 1], d = 1.6 + 3.4 * ((i * 0.618 + t * 7.3) % 1); return [p[0] + p[2] * (x - d), y + back * d, p[1] + p[3] * (x - d)]; };
  return { geo: g, stand, bushes, bank: B, run: R };
});
// its stone: joints and grain drawn large, for it is seen from far off; moss, in patches, on whatever faces the sky. A side of a block that one sees all but edge-on is dark: in the light of a
// low moon it would be a white hair down the wall
export const bluffMat = () => { const m = rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { dust: 0x4a6636, dustK: 0.85, crack: 0x3c3a40, size: 13, low: 1.5, bump: 0.9, gain: 1.05 }), stone = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { stone(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= smoothstep(0.03, 0.30, abs(dot(nonPerturbedNormal, normalize(vViewPosition)))); \n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => key() + ' bluff'; return m; };
