// A pond under maples in autumn, seen from straight above and from close by: everything is S times as large as in life, a leaf
// is as wide as three lines. Flat old stones edge it, the line runs over them. The water is dark and clear, and a mirror as
// water is one: where the crowns lie in it one looks down to the bed, to stones and sunken leaves; where the sky lies in it one
// sees only the sky. Leaves float on it and one more comes down, its dark likeness rising to meet it. Where they touch, rings
// run out. They have no light of their own: they only tilt what the water shows.
import * as THREE from 'three';
import { once, canvasTex, mesh, rng, held } from 'models/core.js';
import { wave, smooth, lerp, TAU } from 'places/land.js';
import { SKY } from 'engine/skies.js';
import { woodFloor } from 'models/woodfloor.js';
import { rockFinish, planesGeo } from 'models/rocks.js';
import { leafMat, fallen } from 'models/maple.js';
import { T, POOL } from './plan.js';
const { sin, cos, abs, min, max, hypot, PI } = Math;
const S = 11, LEVEL = -0.30, FIELD = 23, SUN = [0.40, -0.25], RUN = 1.85;      // LEVEL: the water; FIELD: how many metres of water the picture of the crowns covers; SUN: how far the sun leans over for each metre up; RUN: metres a second, a ring's front

// ---- what stands over the water, as one sees it when one looks up: stems that all lean to the middle, boughs, leaves with the sun in them, and the open sky.
// Painted once. In the picture +x is right and +z up; the camera has +x on its left hand
const LOBES = [[0, 1], [0.66, 0.90], [1.26, 0.70], [2.00, 0.36]].flatMap(([a, l]) => a ? [[-a, l], [a, l]] : [[a, l]]).sort((p, q) => p[0] - q[0]);
function leafPath(g, R) { g.beginPath(); g.moveTo(0, R * 0.10); for (const [a, l] of LOBES) { const e = (q, d) => [sin(a + d) * l * R * q, -cos(a + d) * l * R * q], w = 0.19 + 0.05 * l; g.lineTo(...e(0.26, -w * 1.8)); g.quadraticCurveTo(...e(0.62, -w * 1.25), ...e(1, 0)); g.quadraticCurveTo(...e(0.62, w * 1.25), ...e(0.26, w * 1.8)); } g.closePath(); }
const leafShape = () => once('mid2 leaf shape', () => canvasTex(128, 128, (g, w) => { g.translate(w / 2, w * 0.60); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 5; leafPath(g, w * 0.47); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(3, w * 0.34); g.stroke(); }, false));
export function paintCrowns(g, w) {
  const r = rng(37), k = w / FIELD, C = w / 2, U = (x, y) => [C + x * k, C - y * k], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join()},${a})`;
  // the sky, lighter toward the sun; a white cloud goes by
  { const q = g.createLinearGradient(...U(9, -8), ...U(-7, 8)); q.addColorStop(0, '#d3e8f4'); q.addColorStop(0.35, '#86b8e0'); q.addColorStop(1, '#2f66ae'); g.fillStyle = q; g.fillRect(0, 0, w, w); }
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()), e = r(), x = -0.9 + cos(a) * d * 3.3 + 1.4 * e, y = 0.9 + sin(a) * d * 1.15 + 0.5 * sin(x * 1.3), R = (0.35 + 0.85 * r() * (1 - 0.6 * d)) * k, [u, v] = U(x, y), s = clampTo((y - 0.9) * -0.5 + 0.4 * (x + 0.5) * 0.3 + 0.55), q = g.createRadialGradient(u, v, 0, u, v, R), c = mix([176, 188, 218], [255, 252, 246], s); q.addColorStop(0, css(c, 0.20)); q.addColorStop(0.55, css(c, 0.10)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(u - R, v - R, 2 * R, 2 * R); }
  // Leaves, layer over layer; how much of a layer is there goes with how far out it is. The trees on the sun's side show us their shade, a dark mass with
  // light at its rim; those across from it stand in the light
  const HUE = [[70, 16, 30], [140, 24, 32], [204, 48, 30], [236, 104, 36], [250, 172, 62], [232, 214, 104]], hue = (h) => { h = max(0, min(4.999, h * 5)); const i = Math.floor(h); return mix(HUE[i], HUE[i + 1], h - i); };
  const open = (x, y) => hypot(x * 0.78 + 0.2, y * 1.04) - 0.9 * (wave(x, y, 1.15, 4) - 0.5), lit = (x, y) => smooth(0.5 - (x * 0.85 - y * 0.53) / 9);
  const leaf = (x, y, size, c, a) => { const [u, v] = U(x, y); if (u < -30 || v < -30 || u > w + 30 || v > w + 30) return; g.save(); g.translate(u, v); g.rotate(r() * TAU); g.scale(1, 0.55 + 0.45 * r()); g.fillStyle = css(c, a); leafPath(g, size * k); g.fill(); g.restore(); };
  // stems and boughs, from the rim of the picture to its middle. tips: where sprays of leaves sit
  const tips = [], limb = (x, y, a, len, wide, deep) => { const n = 9; let px = x, py = y; for (let i = 0; i < n; i++) { const t = i / n, W = lerp(wide, wide * 0.42, t) * k; a += (r() - 0.5) * 0.24; const nx = px + cos(a) * len / n, ny = py + sin(a) * len / n; g.lineCap = 'round'; g.lineWidth = W; g.strokeStyle = '#1c1418'; g.beginPath(); g.moveTo(...U(px, py)); g.lineTo(...U(nx, ny)); g.stroke(); if (W > 3) { g.lineWidth = W * 0.26; g.strokeStyle = `rgba(206,146,112,${(0.05 + 0.24 * lit(px, py)) * smooth((7.5 - hypot(px, py)) / 3)})`; const o = wide * lerp(0.30, 0.13, t), s = [0.85, -0.53]; g.beginPath(); g.moveTo(...U(px + s[0] * o, py + s[1] * o)); g.lineTo(...U(nx + s[0] * o, ny + s[1] * o)); g.stroke(); }
      px = nx; py = ny; if (deep || i > 2) tips.push([px, py, a]); if (deep < 3 && i > 1 && r() < (deep ? 0.42 : 0.80)) limb(px, py, a + (r() < 0.5 ? -1 : 1) * (0.45 + 0.55 * r()), len * (0.36 + 0.22 * r()), wide * lerp(0.46, 0.26, t), deep + 1); } };
  // behind them cedars, a dark mass: there one will look down into the water
  for (let i = 0; i < 1500; i++) { const a = r() * TAU, R = 2.6 + 12 * Math.sqrt(r()), x = cos(a) * R, y = sin(a) * R, q = open(x, y), o = smooth((q - 2.75) / 0.9); if (o < 0.02) continue; const e = (0.30 + 0.55 * smooth((q - 3) / 2)) * k, [u, v] = U(x, y), f = g.createRadialGradient(u, v, 0, u, v, e), c = mix([9, 20, 24], [22, 34, 30], lit(x, y) * r()); f.addColorStop(0, css(c, 0.9 * o)); f.addColorStop(0.6, css(c, 0.6 * o)); f.addColorStop(1, css(c, 0)); g.fillStyle = f; g.fillRect(u - e, v - e, 2 * e, 2 * e); }
  for (let i = 0; i < 2600; i++) { const a = r() * TAU, R = 2.2 + 3.6 * r(), x = cos(a) * R, y = sin(a) * R, q = open(x, y); if (q < 2.3 || r() > smooth((q - 2.3) / 1.0)) continue; leaf(x, y, 0.10 + 0.09 * r(), mix([14, 20, 26], [44, 22, 26], r()), 0.92); }
  const STEMS = [[0.25, 11.6, 7.4, 0.66], [1.02, 12.4, 6.6, 0.52], [1.75, 11.2, 6.2, 0.46], [2.55, 12.0, 7.0, 0.66], [3.30, 11.4, 5.9, 0.48], [4.05, 12.2, 6.8, 0.58], [4.95, 11.0, 5.6, 0.44], [5.62, 12.0, 7.2, 0.56]]; for (const [a, R, len, wd] of STEMS) limb(cos(a) * R, sin(a) * R, a + PI + (r() - 0.5) * 0.30, len, wd, 0);
  // sprays along the boughs, in clumps with dark between them: in each the leaves of the shade, then fewer in the sun, and at the rim toward the sky those it shines through
  const clump = (x, y) => smooth((wave(x, y, 0.85, 9) * 0.6 + wave(x, y, 1.9, 3) * 0.4 - 0.40) / 0.22);
  for (let layer = 0; layer < 3; layer++) for (const [x, y] of tips) { const l = lit(x, y), rim = smooth(1 - (open(x, y) - 2.6) / 1.5), m0 = clump(x, y), n = [6 * (0.25 + 0.75 * m0), (3 + 3 * l) * m0, (1.6 * l + 3.0 * rim) * (0.25 + 0.75 * m0)][layer]; for (let i = 0; i < n; i++) { const a = r() * TAU, d = [0.85, 0.62, 0.50][layer] * Math.sqrt(r()), u = x + cos(a) * d, v = y + sin(a) * d - 0.12 * layer, q = open(u, v); if (q < 2.05 || r() > 0.30 + 0.70 * smooth((q - 2.05) / 1.6)) continue; const h = 0.08 + 0.44 * wave(u, v, 0.55, 9) + 0.12 * l + 0.14 * rim + 0.14 * (r() - 0.5) + 0.05 * layer, m = [0.22 + 0.12 * l, 0.34 + 0.22 * l, 0.56 + 0.26 * l + 0.20 * rim][layer] * (0.86 + 0.28 * r()); leaf(u, v, [0.19, 0.21, 0.22][layer] * (0.75 + 0.5 * r()), mix([26, 20, 34], hue(h), [0.62, 0.86, 1][layer]).map(e => min(255, e * m)), 0.95); } }
  // where the sun breaks through on its own side: out of focus it is a round spot of light
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { const a = -0.45 + (r() - 0.5) * 2.2, d = 3.2 + 6.0 * r(), [u, v] = U(cos(a) * d, sin(a) * d), R = (0.09 + 0.24 * r() ** 2) * k, q = g.createRadialGradient(u, v, 0, u, v, R), o = 0.10 + 0.40 * r(); q.addColorStop(0, `rgba(255,222,160,${o})`); q.addColorStop(0.78, `rgba(255,206,136,${o * 0.9})`); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(u - R, v - R, 2 * R, 2 * R); } g.globalCompositeOperation = 'source-over';
}
const crowns = () => once('mid2 crowns over the pond', () => canvasTex(1024, 1024, paintCrowns));
const clampTo = (v) => max(0, min(1, v));

// ---- the water. vD: how deep it is there. rip: where the leaf touched it, and how many seconds ago; one: the leaf in the air (x, z, how high, turn)
export const waterMat = (U) => { const m = new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, clipping: true, uniforms: { t: SKY.t, pic: { value: crowns() }, leaf: { value: leafShape() }, ...U },
  vertexShader: '#include <clipping_planes_pars_vertex>\nattribute float aDeep; varying vec2 vP; varying float vD; void main() { vec4 w_ = modelMatrix * vec4(position, 1.0); vP = w_.xz; vD = aDeep; vec4 mvPosition = viewMatrix * w_; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: `varying vec2 vP; varying float vD; uniform float t; uniform vec4 rip, one; uniform sampler2D pic, leaf;\n#include <clipping_planes_pars_fragment>
    void main() {\n#include <clipping_planes_fragment>
      // how it leans: a breath of air, long and slow, with a little trembling on it
      vec2 p = vP, s = 0.0105 * vec2(sin(p.y * 0.9 + t * 0.45 + 0.9 * sin(p.x * 0.5 + 1.0)), cos(p.x * 0.8 - t * 0.38 + 0.8 * sin(p.y * 0.6))) + 0.0050 * vec2(sin(p.y * 2.7 - t * 0.83 + p.x * 1.1), sin(p.x * 3.1 + t * 0.71 - p.y * 0.9)) + 0.0022 * vec2(sin(p.x * 6.1 + p.y * 3.7 + t * 1.6), sin(p.y * 7.3 - p.x * 2.9 - t * 1.4));
      // the rings: long waves run ahead, shorter and lower ones follow, and behind them it lies still again
      if (rip.z > 0.0) { vec2 d = vP - rip.xy; float l = length(d), R = rip.z * ${RUN.toFixed(2)}, w = (R - l) / (0.50 + 0.055 * R); if (w > 0.0 && w < 9.0) s += d / max(l, 0.05) * sin(6.28318 * w * (1.0 + 0.05 * w)) * smoothstep(0.0, 0.5, w) * exp(-0.42 * w) * 0.115 * exp(-0.10 * R) * smoothstep(0.0, 0.35, l); }
      vec2 c = (vP - cameraPosition.xz) / ${FIELD.toFixed(1)} + 0.5; vec3 up = texture2D(pic, c + s * 1.05).rgb;
      float sun = dot(s, vec2(0.85, -0.53)); up = up * (1.0 + clamp(sun * 7.0, -0.45, 0.9)) + vec3(1.0, 0.90, 0.72) * smoothstep(0.045, 0.115, sun) * 0.55;
      // the leaf in the air lies in it too, dark against the sky: we see its shaded side
      if (one.z > 0.02) { float H = cameraPosition.y - ${LEVEL.toFixed(2)}; vec2 q = cameraPosition.xz + (vP + s * 9.0 - cameraPosition.xz) * (H + one.z) / H - one.xy; float a = cos(one.w), b = sin(one.w); q = vec2(q.x * a - q.y * b, q.x * b + q.y * a) / 1.18; if (max(abs(q.x), abs(q.y)) < 0.5) up = mix(up, vec3(0.085, 0.018, 0.022), texture2D(leaf, q + 0.5).a * 0.85); }
      up *= mix(0.30, 1.0, smoothstep(0.10, 1.05, vD));      // (close to its edge the bank itself lies in it, in the shade)
      float seen = 0.92 * exp(-0.62 * vD) * (1.0 - 0.88 * smoothstep(0.12, 0.42, dot(up, vec3(0.30, 0.50, 0.20)))); vec3 deep = mix(vec3(0.030, 0.052, 0.040), vec3(0.006, 0.020, 0.026), smoothstep(0.0, 2.6, vD));
      gl_FragColor = vec4(up * 0.80 + deep * (1.0 - seen), 1.0 - seen); }` }); m.name = 'pond'; return m; };

// ---- leaves that float: each a sheet that curls, laid flat on the water. They turn and drift a little by themselves, and a ring that goes by lifts and tips them
const CELL = [[0.5, 0.5], [0.75, 0.5], [0.5, 0], [0.75, 0]];      // (single leaves in tex/maple_floor.webp: models/maple.js)
function leaves(list, at0 = false) {
  const n = 5, P = [], N = [], V = [], C = [], A = [], M = [], I = []; for (const { x, z, k, turn, hue, age, cup, tw, cell, s } of list) { const o = P.length / 3, c = cos(turn), q = sin(turn), y = (a, b) => k * (cup * 2 * (a * a + b * b) + tw * 2 * a * b + 0.05 * sin(a * 9 + s) * cos(b * 8 + s)), e = 0.02;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = i / (n - 1) - 0.5, b = j / (n - 1) - 0.5, dx = (y(a + e, b) - y(a - e, b)) / (2 * e * k), dz = (y(a, b + e) - y(a, b - e)) / (2 * e * k), nx = -dx, nz = -dz, L = hypot(nx, 1, nz); P.push(x + k * (a * c - b * q), y(a, b), z + k * (a * q + b * c)); N.push((nx * c - nz * q) / L, 1 / L, (nx * q + nz * c) / L); V.push(CELL[cell][0] + 0.25 * a + 0.125, CELL[cell][1] + 0.5 * b + 0.25); C.push(1, hue, age); A.push(-q, 0, c, 0); M.push(x, z, s, k); if (i && j) { const d = o + j * n + i; I.push(d - n - 1, d - 1, d - n, d - n, d - 1, d); } } }
  const g = new THREE.BufferGeometry(); for (const [name, a, m] of [['position', P, 3], ['normal', N, 3], ['uv', V, 2], ['color', C, 3], ['aAxis', A, 4], ['aSit', M, 4]]) if (name !== 'aSit' || !at0) g.setAttribute(name, new THREE.Float32BufferAttribute(a, m)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 1; return g;
}
const own = (name, vert, pars = '', U = {}) => { const m = leafMat({ kind: 'floor', hue: 0.60 }).clone(), was = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { was.call(m, s, q); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + pars); s.vertexShader = vert(s.vertexShader); }; m.customProgramCacheKey = () => name; m.name = name; return m; };
const floating = (U) => own('leaves on the pond', (v) => v.replace('vec3 transformed = mpLocal;', `vec3 transformed = mpLocal; { vec2 o = position.xz - aSit.xy, m = 0.09 * vec2(sin(t * 0.30 + aSit.z), cos(t * 0.27 + aSit.z * 1.7)); float a = 0.15 * sin(t * 0.21 + aSit.z * 2.3), ca = cos(a) - 1.0, sa = sin(a); m += vec2(o.x * ca - o.y * sa, o.x * sa + o.y * ca);
      if (rip.z > 0.0) { vec2 d = aSit.xy - rip.xy; float l = length(d), R = rip.z * ${RUN.toFixed(2)}, w = (R - l) / (0.50 + 0.055 * R); if (w > 0.0 && w < 9.0) { d /= max(l, 0.05); float k = smoothstep(0.0, 0.5, w) * exp(-0.42 * w) * exp(-0.10 * R), f = 6.28318 * w * (1.0 + 0.05 * w); m += d * 0.13 * k * sin(f); transformed.y += k * (0.06 * cos(f) + 0.30 * sin(f) * dot(o, d)); } }
      transformed.xz += m; }`), 'attribute vec4 aSit; uniform float t; uniform vec4 rip;', { t: SKY.t, rip: U.rip });
const inTheAir = () => own('the leaf over the pond', (v) => v.replace('vec3 mpU = normalize(normal), mpT = normalize(aAxis.xyz)', 'vec3 mpU = normalize(mat3(modelMatrix) * normal), mpT = normalize(mat3(modelMatrix) * aAxis.xyz)'));

// ---- a flat stone of the edge, w across the way and l along it, its top at y 0: worn smooth, its shoulders round, its foot in the water
function slab(w, l, seed) {
  const r = rng(seed), n = 44, F = [[0, 0], [0.35, -0.004], [0.62, -0.014], [0.80, -0.036], [0.90, -0.078], [0.960, -0.15], [0.995, -0.27], [1.015, -0.45], [1.0, -0.8], [0.94, -1.6]], P = [], C = [], I = [], a1 = r() * TAU, a2 = r() * TAU, a3 = r() * TAU, tip = [(r() - 0.5) * 0.03, (r() - 0.5) * 0.03];
  for (const [f, y] of F) for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), R = (abs(c / (w / 2)) ** 3 + abs(s / (l / 2)) ** 3) ** (-1 / 3) * (1 + 0.055 * sin(2 * a + a1) + 0.040 * sin(3 * a + a2) + 0.018 * sin(7 * a + a3)), x = c * R * f, z = s * R * f, h = y + (y > -0.3 ? x * tip[0] + z * tip[1] + 0.030 * (wave(x + seed * 7, z, 1.9, seed) - 0.55) : 0), wet = smooth((h - LEVEL + 0.02) / 0.10); P.push(x, h, z); const t = (0.86 + 0.14 * wave(x + seed, z, 1.1, 3)) * lerp(0.40, 1, wet); C.push(t, t, t * lerp(0.92, 1, wet)); }
  for (let j = 0; j + 1 < F.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const pebble = (seed) => once('mid2 pebble' + seed, () => { const r = rng(300 + seed), L = []; for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + 0.5) / 12, a = i * 2.39996 + r(), q = Math.sqrt(1 - y * y); L.push([cos(a) * q, y, sin(a) * q, 0.78 + 0.26 * r()]); } return planesGeo(L, 16, 10, 5, 0.62); });

export function* pool(W) {
  const r = rng(12), { x: X, z: Z, leaf: far } = POOL, lx = X - far, lz = Z, U = held({ rip: { value: new THREE.Vector4(lx, lz, -1, 0) }, one: { value: new THREE.Vector4(lx, lz, 9, 0) } }), still = held({ turn: 0 });
  // the lie of the land. u: from the way out over the water, v: along it. edge(v): where the water begins
  const edge = (v) => 0.86 + 0.26 * (wave(v, 0, 0.9, 5) - 0.5), deepAt = (u, v) => { const d = u - edge(v); return max(0, 0.16 + 0.34 * d + 0.030 * d * d + 0.16 * (wave(u, v, 1.3, 8) - 0.5) * min(1, max(0, d))); };
  const H = (x, z) => { const u = X - x, v = z - Z, d = u - edge(v); return d > 0 ? LEVEL - min(3.4, deepAt(u, v)) : -0.14 + 0.30 * smooth((-u - 1.1) / 2.2) + 0.12 * (wave(x, z, 1.1, 2) - 0.5) * smooth((-u - 0.9) / 1.0) - 0.30 * smooth(1 - (-d) / 0.5); };
  woodFloor(W, { x0: X - 20, z0: Z - 12, w: 27, d: 24, step: 0.45, h: H, size: S, moss: (x, z) => X - x < -0.6 ? 0.72 + 0.4 * wave(x, z, 0.7, 9) : X - x < 1.4 ? 0.55 : 0.10, litter: (x, z) => X - x < 0 ? 0.10 + 0.22 * wave(x, z, 0.5, 4) : 0.34 * wave(x, z, 0.6, 1), light: (x, z) => 1 - 0.35 * smooth((X - x - 1.5) / 4), name: 'bank and bed of the pond' }); yield;
  // the stones it is edged with, side by side; the line runs over the middle of them
  { const M = [0x8b8a86, 0x7d8083, 0x96918a].map((c, i) => rockFinish(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.82 }), { dust: 0x5b7034, dustK: 0.30, crack: 0x33322e, bump: 0.8, size: 2.6 + 0.5 * i, joints: 0 })); let z = -10.4; for (let i = 0; z < 10.4; i++) { const l = 1.55 + 1.25 * r(), w = 2.05 + 0.55 * r(), o = mesh(slab(w, l, 70 + i), M[i % 3]); o.name = 'stone of the edge'; W.add(o, X + 0.02 + 0.16 * (r() - 0.5), Z + z + l / 2, { y: -0.015, ry: (r() - 0.5) * 0.12 }); z += l * 0.985 + 0.05; } } yield;
  // stones on the bed, close together by the edge, and a few in the moss
  { const L = [[], [], [], []], all = []; for (let i = 0; i < 900 && all.length < 250; i++) { const on = r() < 0.055, u = on ? -1.5 - 2.6 * r() : 0.9 + 5.4 * r() ** 1.7, v = (r() - 0.5) * 19, k = on ? 0.12 + 0.20 * r() : (0.13 + 0.34 * r() ** 2) * (1 + 0.5 * smooth((2.4 - u) / 1.5)); if (all.some(q => hypot(q[0] - u, q[1] - v) < (q[2] + k) * 0.86)) continue; all.push([u, v, k]); L[i % 4].push([X - u, H(X - u, Z + v) + k * (on ? -0.10 : 0.22), Z + v, r() * TAU, k]); }
    const C = [0x9c978c, 0x868a8c, 0xa39782, 0x8d8f80]; for (const [i, l] of L.entries()) { const o = mesh(pebble(i), rockFinish(new THREE.MeshStandardMaterial({ color: C[i], vertexColors: true, roughness: 0.75 }), { dust: 0x4a5a34, dustK: 0.35, crack: 0x33322e, bump: 0.6, size: 1.4, joints: 0 })); o.name = 'pebble'; W.many(o, l, { shadow: true }); } } yield;
  // leaves on the bank and leaves long since sunk
  { const L = []; for (let i = 0; i < 46; i++) { const u = -0.85 - 3.6 * r(), v = (r() - 0.5) * 19; L.push([X - u, Z + v, S * (0.78 + 0.35 * r()), r() * TAU, r() < 0.3 ? 0.5 * r() : 0, 1]); } for (const [u, v] of [[0.62, -3.6], [-0.60, 1.3], [0.66, 5.2], [-0.62, -7.0]]) L.push([X - u, Z + v, S * 0.9, r() * TAU, 0, 1]); fallen(W, { singles: L, y: (x, z) => X - x > -0.95 ? 0.02 : H(x, z), hue: 0.60, seed: 4 });
    const D = []; for (let i = 0; i < 130; i++) { const u = 1.3 + 5.2 * r() ** 1.3, v = (r() - 0.5) * 19; D.push([X - u, Z + v, S * (0.70 + 0.35 * r()), r() * TAU, 0.70 + 0.3 * r(), 0.75]); } fallen(W, { singles: D, y: (x, z) => H(x, z) + 0.05, hue: 0.50, seed: 9 }); } yield;
  // the leaves on the water: drifted together by the stones and in a long bow across it, single ones between; round the place where the last one comes down it is empty
  const swim = []; for (let i = 0; i < 4000 && swim.length < 150; i++) { const u = 1.5 + 14 * r(), v = (r() - 0.5) * 18, x = X - u, z = Z + v, bow = Math.exp(-(((v + 2.6 - 0.055 * (u - 3) ** 2) / 1.0) ** 2)) * smooth((u - 3.4) / 2), by = Math.exp(-(((u - edge(v) - 0.7) / 0.55) ** 2)) * smooth(wave(v, 3, 0.6, 2) * 2 - 0.7), much = max(0.10, 0.95 * bow, 0.85 * by); if (r() > much || hypot(x - lx, z - lz) < 2.05 || u - edge(v) < 0.35 || swim.some(a => hypot(a.x - x, a.z - z) < 0.60 * (a.k + 0.9) * (0.62 + 0.5 * r()))) continue;
    swim.push({ x, z, k: S * 0.104 * (0.72 + 0.42 * r()), turn: r() * TAU, hue: clampTo(0.5 + (wave(x, z, 0.6, 7) - 0.5) * 0.55 + 0.42 * (r() - 0.5)), age: r() < 0.14 ? 0.35 + 0.3 * r() : 0.12 * r(), cup: 0.03 + 0.20 * r() ** 2, tw: (r() - 0.5) * 0.14, cell: Math.floor(r() * 4), s: r() * TAU }); }
  { const o = mesh(leaves(swim), floating(U), 0, 0, 0, false); o.receiveShadow = true; o.name = 'leaves on the water'; W.add(o, 0, 0, { y: LEVEL + 0.03 }); } yield;
  // their shadows on the bed, soft, and further from them the deeper it is
  { const P = [], V = [], C = [], I = []; for (const { x, z, k, turn } of swim) { const d = min(3, deepAt(X - x, z - Z)); if (d > 2.4) continue; const cx = x - SUN[0] * d, cz = z - SUN[1] * d, y = H(cx, cz) + 0.09, h = k * (0.52 + 0.10 * d), c = cos(turn), q = sin(turn), o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(cx + h * (a * c - b * q), y, cz + h * (a * q + b * c)); V.push((a + 1) / 2, (b + 1) / 2); C.push(1, 1, 1, 1 - d / 2.6); } I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const o = mesh(g, new THREE.MeshBasicMaterial({ map: leafShape(), color: 0x050807, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false }), 0, 0, 0, false); o.name = 'shadows of the leaves'; o.renderOrder = -2; W.add(o, 0, 0); } yield;
  { const g = new THREE.PlaneGeometry(26, 24, 52, 48).rotateX(-PI / 2), p = g.attributes.position, d = new Float32Array(p.count), x0 = X - 12.4; for (let i = 0; i < p.count; i++) d[i] = deepAt(X - (p.getX(i) + x0), p.getZ(i)); g.setAttribute('aDeep', new THREE.BufferAttribute(d, 1)); const o = new THREE.Mesh(g, waterMat(U)); o.name = 'pond'; o.renderOrder = -1; W.add(o, x0, Z, { y: LEVEL }); } yield;
  // the one that comes down
  const one = mesh(leaves([{ x: 0, z: 0, k: 1.24, turn: 0, hue: 0.66, age: 0, cup: 0.16, tw: 0.10, cell: 0, s: 1 }], true), inTheAir(), 0, 0, 0, false); one.name = 'the leaf'; W.add(one, lx, lz, { y: 3 });
  W.each((b, dt, t) => {
    if (b < T.leaf - 1 || b > T.rim + 1) return; U.rip.value.z = b - (T.ask + 0.18);
    const f = clampTo((b - T.leaf) / (T.ask - 1.2 - T.leaf)), y = lerp(3.4, 0.9, smooth(f)) * (b > T.ask ? max(0, 1 - ((b - T.ask) / 0.18) ** 2) : 1), up = min(1, y / 0.9); if (b <= T.ask) still.turn = t * 0.9;
    one.position.set(lx + 0.35 * up * sin(t * 1.1), LEVEL + 0.04 + y, lz + 0.25 * up * cos(t * 0.9)); one.rotation.set(0.28 * up * sin(t * 1.7), still.turn, 0.28 * up * cos(t * 1.4)); U.one.value.set(one.position.x, one.position.z, y, still.turn);
  });
  yield;
}
